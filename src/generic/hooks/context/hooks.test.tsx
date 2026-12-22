import { ReactNode } from 'react';
import { renderHook } from '@testing-library/react';
import { logError, mergeSiteConfig } from '@openedx/frontend-base';

import { useIframe } from './hooks';
import { IframeProvider } from './iFrameContext';

jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  logError: jest.fn(),
}));

const wrapper = ({ children }: { children: ReactNode; }) => (
  <IframeProvider>
    {children}
  </IframeProvider>
);

describe('useIframe hook', () => {
  it('throws an error when used outside of IframeProvider', () => {
    expect(() => {
      renderHook(() => useIframe());
    }).toThrow('useIframe must be used within an IframeProvider');
  });

  it('returns context value when used inside IframeProvider', () => {
    const { result } = renderHook(() => useIframe(), { wrapper });
    expect(result.current).toHaveProperty('setIframeRef');
    expect(result.current).toHaveProperty('sendMessageToIframe');
  });
});

describe('sendMessageToIframe', () => {
  let iframe: HTMLIFrameElement;

  beforeEach(() => {
    iframe = document.createElement('iframe');
    document.body.appendChild(iframe);
  });

  afterEach(() => {
    iframe.remove();
    jest.restoreAllMocks();
  });

  const renderWithIframe = () => {
    const { result } = renderHook(() => useIframe(), { wrapper });
    result.current.setIframeRef({ current: iframe });
    return result.current.sendMessageToIframe;
  };

  it('posts to the iframe for the CMS origin only, never to any origin', () => {
    mergeSiteConfig({ cmsBaseUrl: 'https://studio.example.com/' });
    const postMessage = jest.spyOn(iframe.contentWindow!, 'postMessage').mockImplementation(() => {});
    const sendMessageToIframe = renderWithIframe();

    sendMessageToIframe('refreshXBlock', { locator: 'block-v1:x' });

    expect(postMessage).toHaveBeenCalledWith(
      { type: 'refreshXBlock', payload: { locator: 'block-v1:x' } },
      'https://studio.example.com',
    );
  });

  it('posts to this page\'s own window for this page\'s origin', () => {
    const postMessage = jest.spyOn(window, 'postMessage').mockImplementation(() => {});
    const sendMessageToIframe = renderWithIframe();

    sendMessageToIframe('editXBlock', { id: 'block-v1:x' }, window);

    expect(postMessage).toHaveBeenCalledWith(
      { type: 'editXBlock', payload: { id: 'block-v1:x' } },
      window.location.origin,
    );
  });

  it('logs, and posts nothing, when there is no iframe yet', () => {
    const { result } = renderHook(() => useIframe(), { wrapper });

    result.current.sendMessageToIframe('refreshXBlock', null);

    expect(logError).toHaveBeenCalledWith('Iframe is not accessible or loaded yet.');
  });
});
