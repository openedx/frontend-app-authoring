import { act, renderHook } from '@testing-library/react';
import { mergeSiteConfig } from '@openedx/frontend-base';

import { getCmsOrigin, getUrlOrigin, isMessageFrom } from '@src/generic/hooks/origins';
import { useCmsMessageListener } from '@src/generic/hooks/useCmsMessageListener';
import { useIframeMessages } from '@src/generic/hooks/useIframeMessages';

const dispatch = (init: MessageEventInit) =>
  act(() => {
    window.dispatchEvent(new MessageEvent('message', init));
  });

const attackerOrigin = 'http://attacker.example.org';

describe('origins', () => {
  it('gives the origin of a URL, without its path', () => {
    expect(getUrlOrigin('http://studio.local.openedx.io:8001/container_embed/block-v1:x')).toBe(
      'http://studio.local.openedx.io:8001',
    );
  });

  it('resolves a relative URL against the page', () => {
    expect(getUrlOrigin('/container_embed/x')).toBe(window.location.origin);
  });

  it('gives the CMS origin from the site config, as it is when called', () => {
    // As in `site.config.test.tsx`
    expect(getCmsOrigin()).toBe('http://localhost:18010');
    mergeSiteConfig({ cmsBaseUrl: 'https://studio.example.com/some/path/' });
    expect(getCmsOrigin()).toBe('https://studio.example.com');
  });

  it('refuses to make up a CMS origin when the site config has none', () => {
    mergeSiteConfig({ cmsBaseUrl: '' });
    expect(() => getCmsOrigin()).toThrow('cmsBaseUrl');
  });

  describe('isMessageFrom', () => {
    const cmsOrigin = 'http://localhost:18010';
    const selfTypes = ['selfType'];
    let otherFrame: HTMLIFrameElement;

    beforeEach(() => {
      otherFrame = document.createElement('iframe');
      document.body.appendChild(otherFrame);
    });

    afterEach(() => {
      otherFrame.remove();
    });

    it('takes any message from the expected origin', () => {
      const event = new MessageEvent('message', { data: { type: 'anyType' }, origin: cmsOrigin });
      expect(isMessageFrom(event, cmsOrigin, selfTypes)).toBe(true);
    });

    it('takes a message this page sends itself only if its type is listed', () => {
      const listed = new MessageEvent('message', { data: { type: 'selfType' }, source: window });
      const unlisted = new MessageEvent('message', { data: { type: 'otherType' }, source: window });
      expect(isMessageFrom(listed, cmsOrigin, selfTypes)).toBe(true);
      expect(isMessageFrom(listed, cmsOrigin)).toBe(false);
      expect(isMessageFrom(unlisted, cmsOrigin, selfTypes)).toBe(false);
    });

    it('ignores a message from another origin or another window, whatever its type', () => {
      const fromAttacker = new MessageEvent('message', { data: { type: 'selfType' }, origin: attackerOrigin });
      const fromOtherWindow = new MessageEvent('message', {
        data: { type: 'selfType' },
        origin: window.location.origin,
        source: otherFrame.contentWindow,
      });
      // Such as one a script dispatches by hand, without saying it is this page's
      const withoutOrigin = new MessageEvent('message', { data: { type: 'selfType' } });
      expect(isMessageFrom(fromAttacker, cmsOrigin, selfTypes)).toBe(false);
      expect(isMessageFrom(fromOtherWindow, cmsOrigin, selfTypes)).toBe(false);
      expect(isMessageFrom(withoutOrigin, cmsOrigin, selfTypes)).toBe(false);
    });
  });
});

describe('useCmsMessageListener', () => {
  it('passes on messages from the CMS origin, and the listed ones from this page to itself, only', () => {
    const handler = jest.fn();
    renderHook(() => useCmsMessageListener(handler, ['selfType']));

    dispatch({ data: { type: 'fromCms' }, origin: getCmsOrigin() });
    dispatch({ data: { type: 'selfType' }, source: window });
    dispatch({ data: { type: 'unlistedSelfType' }, source: window });
    dispatch({ data: { type: 'fromElsewhere' }, origin: attackerOrigin });
    dispatch({ data: { type: 'noOrigin' } });

    expect(handler.mock.calls.map(([event]) => event.data.type)).toEqual(['fromCms', 'selfType']);
  });

  it('follows the CMS origin in the site config', () => {
    mergeSiteConfig({ cmsBaseUrl: 'https://studio.example.com' });
    const handler = jest.fn();
    renderHook(() => useCmsMessageListener(handler));

    dispatch({ data: { type: 'oldCms' }, origin: 'http://localhost:18010' });
    dispatch({ data: { type: 'newCms' }, origin: 'https://studio.example.com' });

    expect(handler.mock.calls.map(([event]) => event.data.type)).toEqual(['newCms']);
  });
});

describe('useIframeMessages', () => {
  const handler = jest.fn();
  const selfHandler = jest.fn();
  const handlers = { someType: handler, selfType: selfHandler };
  const selfTypes = ['selfType'];

  beforeEach(() => {
    handler.mockClear();
    selfHandler.mockClear();
  });

  it('calls the handler for a message of its type from the expected origin', () => {
    renderHook(() => useIframeMessages(handlers, getCmsOrigin()));

    dispatch({ data: { type: 'someType', payload: { id: 1 } }, origin: getCmsOrigin() });

    expect(handler).toHaveBeenCalledWith({ id: 1 });
  });

  it('ignores a message from another origin', () => {
    renderHook(() => useIframeMessages(handlers, getCmsOrigin(), selfTypes));

    dispatch({ data: { type: 'someType', payload: { id: 1 } }, origin: attackerOrigin });
    dispatch({ data: { type: 'selfType', payload: { id: 1 } }, origin: attackerOrigin });
    // The page's own origin is not the CMS's
    dispatch({ data: { type: 'someType', payload: { id: 2 } }, origin: window.location.origin });
    // Nor is a message without one
    dispatch({ data: { type: 'someType', payload: { id: 3 } } });

    expect(handler).not.toHaveBeenCalled();
    expect(selfHandler).not.toHaveBeenCalled();
  });

  it('takes a message this page posts to itself only for the types it lists', () => {
    renderHook(() => useIframeMessages(handlers, getCmsOrigin(), selfTypes));

    dispatch({ data: { type: 'selfType', payload: { id: 1 } }, origin: window.location.origin, source: window });
    dispatch({ data: { type: 'someType', payload: { id: 2 } }, origin: window.location.origin, source: window });

    expect(selfHandler).toHaveBeenCalledWith({ id: 1 });
    expect(handler).not.toHaveBeenCalled();
  });

  it('ignores messages of types it has no handler for, inherited names included', () => {
    renderHook(() => useIframeMessages(handlers, getCmsOrigin()));

    dispatch({ data: { type: 'otherType' }, origin: getCmsOrigin() });
    dispatch({ data: { type: 'toString' }, origin: getCmsOrigin() });
    dispatch({ data: 'a plain string', origin: getCmsOrigin() });
    dispatch({ data: null, origin: getCmsOrigin() });

    expect(handler).not.toHaveBeenCalled();
  });

  it('stops listening when unmounted', () => {
    const { unmount } = renderHook(() => useIframeMessages(handlers, getCmsOrigin()));
    unmount();

    dispatch({ data: { type: 'someType' }, origin: getCmsOrigin() });

    expect(handler).not.toHaveBeenCalled();
  });
});
