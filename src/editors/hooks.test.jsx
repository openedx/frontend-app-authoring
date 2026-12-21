import { sendTrackEvent } from '@openedx/frontend-base';
import { useLocation, useNavigationType } from 'react-router-dom';
import { act } from '@testing-library/react';

import { initializeMocks, render } from '@src/testUtils';
import * as hooks from './hooks';

jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  sendTrackEvent: jest.fn(),
}));

describe('hooks', () => {
  const locationTemp = window.location;
  beforeAll(() => {
    delete window.location;
    window.location = {
      assign: jest.fn(),
      replace: jest.fn(),
    };
  });
  afterAll(() => {
    window.location = locationTemp;
  });
  beforeEach(() => {
    window.location.assign.mockClear();
    window.location.replace.mockClear();
  });

  describe('navigateTo', () => {
    const destination = 'HoME';
    beforeEach(() => {
      hooks.navigateTo(destination);
    });
    test('it calls window assign', () => {
      expect(window.location.assign).toHaveBeenCalled();
    });
  });

  describe('useNavigateTo', () => {
    let navigate;
    let currentPath;
    let navigationType;
    const Probe = () => {
      navigate = hooks.useNavigateTo();
      const location = useLocation();
      currentPath = `${location.pathname}${location.search}${location.hash}`;
      navigationType = useNavigationType();
      return null;
    };

    beforeEach(() => {
      initializeMocks();
      // Every path renders the probe, so it sees where the router went.
      render(<Probe />, { path: '*', routerProps: { initialEntries: ['/start'] } });
    });

    test('it opens an Authoring page through the router', () => {
      act(() => {
        navigate('/course/c1/container/u1#b1');
      });
      expect(currentPath).toEqual('/course/c1/container/u1#b1');
      expect(navigationType).toEqual('PUSH');
      expect(window.location.assign).not.toHaveBeenCalled();
    });

    test('it opens an Authoring page in place of the current one, with replace', () => {
      act(() => {
        navigate('/course/c1/editor/video_upload/b1', { replace: true });
      });
      expect(currentPath).toEqual('/course/c1/editor/video_upload/b1');
      expect(navigationType).toEqual('REPLACE');
      expect(window.location.assign).not.toHaveBeenCalled();
      expect(window.location.replace).not.toHaveBeenCalled();
    });

    test('it loads a full URL in full', () => {
      act(() => {
        navigate('http://studio.example/library/l1');
      });
      expect(window.location.assign).toHaveBeenCalledWith('http://studio.example/library/l1');
      expect(currentPath).toEqual('/start');
    });

    test('it loads a full URL in full in place of the current page, with replace', () => {
      act(() => {
        navigate('http://studio.example/library/l1', { replace: true });
      });
      expect(window.location.replace).toHaveBeenCalledWith('http://studio.example/library/l1');
      expect(window.location.assign).not.toHaveBeenCalled();
      expect(currentPath).toEqual('/start');
    });
  });

  describe('sendEditorEvent', () => {
    const SAVED_ENV = process.env;
    beforeEach(() => {
      process.env = { ...SAVED_ENV };
      sendTrackEvent.mockClear();
    });
    afterAll(() => {
      process.env = SAVED_ENV;
    });

    test('it sends the event with its data', () => {
      process.env.NODE_ENV = 'prod';
      hooks.sendEditorEvent('iThapPeneDEVent', { dATAonEveNT: 1 });
      expect(sendTrackEvent).toHaveBeenCalledTimes(1);
      expect(sendTrackEvent).toHaveBeenCalledWith('iThapPeneDEVent', { dATAonEveNT: 1 });
    });

    test('it sends nothing in development', () => {
      process.env.NODE_ENV = 'development';
      hooks.sendEditorEvent('iThapPeneDEVent', { dATAonEveNT: 1 });
      expect(sendTrackEvent).not.toHaveBeenCalled();
    });
  });

  describe('nullMethod', () => {
    it('returns an empty object', () => {
      expect(hooks.nullMethod()).toEqual({});
    });
  });
});
