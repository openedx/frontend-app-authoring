import { sendTrackEvent } from '@openedx/frontend-base';

import { keyStore } from './utils';
import * as hooks from './hooks';

jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  sendTrackEvent: jest.fn(),
}));

const hookKeys = keyStore(hooks);

describe('hooks', () => {
  const locationTemp = window.location;
  beforeAll(() => {
    delete window.location;
    window.location = {
      assign: jest.fn(),
    };
  });
  afterAll(() => {
    window.location = locationTemp;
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

  describe('navigateCallback', () => {
    let output;
    const SAVED_ENV = process.env;
    const destination = 'hOmE';
    beforeEach(() => {
      jest.resetModules();
      process.env = { ...SAVED_ENV };
      output = hooks.navigateCallback({ destination });
    });
    afterAll(() => {
      process.env = SAVED_ENV;
    });
    test('it calls sendTrackEvent if given analyticsEvent and analytics', () => {
      process.env.NODE_ENV = 'prod';
      const analyticsEvent = 'iThapPeneDEVent';
      const analytics = 'dATAonEveNT';
      output = hooks.navigateCallback({
        destination,
        analyticsEvent,
        analytics,
      });
      output();
      expect(sendTrackEvent).toHaveBeenCalledTimes(1);
      expect(sendTrackEvent).toHaveBeenCalledWith(analyticsEvent, analytics);
    });
    test('it calls navigateTo with output destination', () => {
      const spy = jest.spyOn(hooks, hookKeys.navigateTo);
      output();
      expect(spy).toHaveBeenCalledWith(destination);
    });
    it('should call returnFunction and return null', () => {
      const returnFunction = jest.fn(() => (response) => response);
      output = hooks.navigateCallback({
        destination,
        returnFunction,
      });
      const returnedOutput = output();
      expect(returnFunction).toHaveBeenCalled();
      expect(returnedOutput).toEqual(undefined);
    });
  });

  describe('nullMethod', () => {
    it('returns an empty object', () => {
      expect(hooks.nullMethod()).toEqual({});
    });
  });
});
