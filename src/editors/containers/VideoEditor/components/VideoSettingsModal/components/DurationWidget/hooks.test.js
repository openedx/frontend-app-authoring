import { act, renderHook } from '@testing-library/react';

import * as hooks from './hooks';
import messages from '../messages';

let testMethod;
const intl = {
  formatMessage: jest.fn(val => val),
};

const [h, m, s] = [3600000, 60000, 1000];
const durationPairs = [
  [0, '00:00:00'],
  [5000, '00:00:05'],
  [60000, '00:01:00'],
  [3600000, '01:00:00'],
  [3665000, '01:01:05'],
];
const trickyDurations = [
  ['10:00', 600000],
  ['23', 23000],
  ['99:99:99', 99 * (m + s + h)],
  ['23:42:81', 23 * h + 42 * m + 81 * s],
];
let props;

describe('Video Settings DurationWidget hooks', () => {
  describe('durationWidget', () => {
    const duration = { startTime: 0, stopTime: 10000 };
    let updateField;
    const render = (initialDuration = duration) =>
      renderHook(
        ({ value }) => hooks.durationWidget({ duration: value, updateField }),
        { initialProps: { value: initialDuration } },
      );

    beforeEach(() => {
      updateField = jest.fn();
      document.activeElement.selectionStart = undefined;
    });

    it('shows the duration as hh:mm:ss strings', () => {
      const { result } = render();
      expect(result.current.unsavedDuration).toEqual({ startTime: '00:00:00', stopTime: '00:00:10' });
    });
    it('follows the duration when it changes', () => {
      const { result, rerender } = render();
      rerender({ value: { startTime: 5000, stopTime: 60000 } });
      expect(result.current.unsavedDuration).toEqual({ startTime: '00:00:05', stopTime: '00:01:00' });
    });
    it('keeps typed input unsaved until blur', () => {
      const { result } = render();
      act(() => {
        result.current.onChange('startTime')({ target: { value: '00:00:0' } });
      });
      expect(result.current.unsavedDuration).toEqual({ startTime: '00:00:0', stopTime: '00:00:10' });
      expect(updateField).not.toHaveBeenCalled();
    });
    it('ignores typed input that is not a duration', () => {
      const { result } = render();
      act(() => {
        result.current.onChange('startTime')({ target: { value: 'abc' } });
      });
      expect(result.current.unsavedDuration).toEqual({ startTime: '00:00:00', stopTime: '00:00:10' });
    });
    it('saves the field on blur', () => {
      const { result } = render();
      act(() => {
        result.current.onBlur('startTime')({ target: { value: '00:00:05' } });
      });
      expect(updateField).toHaveBeenCalledWith({ duration: { startTime: 5000, stopTime: 10000 } });
      expect(result.current.unsavedDuration).toEqual({ startTime: '00:00:05', stopTime: '00:00:10' });
    });
    it('drops a trailing colon on backspace at the end of the field', () => {
      const { result } = render();
      act(() => {
        result.current.onChange('stopTime')({ target: { value: '00:' } });
      });
      document.activeElement.selectionStart = 3;
      act(() => {
        result.current.onKeyDown('stopTime')({ key: 'Backspace' });
      });
      expect(result.current.unsavedDuration.stopTime).toEqual('00');
    });
    describe('getTotalLabel', () => {
      let testLabel;
      beforeEach(() => {
        testLabel = render().result.current.getTotalLabel;
      });
      it('returns fullVideoLength message when no startTime and no stop Time are set', () => {
        expect(testLabel({
          durationString: {},
          subtitle: true,
          intl,
        })).toEqual(messages.fullVideoLength);
      });
      it('returns startAt message for subtitle when only startTime is set', () => {
        expect(testLabel({
          durationString: {
            startTime: '00:00:00',
          },
          subtitle: true,
          intl,
        })).toEqual(messages.startsAt);
      });
      it('returns null for widget (not subtitle) when there only startTime is set', () => {
        expect(testLabel({
          durationString: {
            startTime: '00:00:00',
          },
          subtitle: false,
          intl,
        })).toEqual(null);
      });
      it('returns total message when at least stopTime is set', () => {
        expect(testLabel({
          durationString: {
            startTime: '00:00:00',
            stopTime: '00:00:10',
          },
          subtitle: false,
          intl,
        })).toEqual(messages.total);
      });
      it('returns custom message when at least stopTime is set and subtitle is true', () => {
        expect(testLabel({
          durationString: {
            startTime: '00:00:00',
            stopTime: '00:00:10',
          },
          subtitle: true,
          intl,
        })).toEqual(messages.custom);
      });
    });
  });
  describe('durationString', () => {
    beforeEach(() => {
      testMethod = hooks.durationString;
    });
    it('returns an object that maps durationStringFromValue to the passed duration keys', () => {
      const testDuration = { startTime: 1000, stopTime: 2000, other: 'values' };
      expect(testMethod(testDuration)).toEqual({
        startTime: '00:00:01',
        stopTime: '00:00:02',
      });
    });
  });
  describe('durationStringFromValue', () => {
    beforeEach(() => {
      testMethod = hooks.durationStringFromValue;
    });
    it('returns 00:00:00 if given a bad value', () => {
      const badChecks = ['a', '', null, -1];
      badChecks.forEach(val => expect(testMethod(val)).toEqual('00:00:00'));
    });
    it('translates milliseconds into hh:mm:ss format', () => {
      durationPairs.forEach(
        ([val, dur]) => expect(testMethod(val)).toEqual(dur),
      );
    });
  });
  describe('updateDuration', () => {
    const testValidIndex = 'startTime';
    const testStopIndex = 'stopTime';
    const testValidDuration = '00:00:00';
    const testValidValue = 0;
    const testInvalidDuration = 'abc';
    beforeEach(() => {
      testMethod = hooks.updateDuration;
      props = {
        duration: { startTime: 23000, stopTime: 600000 },
        unsavedDuration: { startTime: '00:00:23', stopTime: '00:10:00' },
        setDuration: jest.fn(),
        setUnsavedDuration: jest.fn(),
        index: 'startTime',
        inputString: '01:23:45',
      };
    });
    describe('if the passed durationString is valid', () => {
      it('sets the unsavedDuration to updated strings and duration to new timestamp value', () => {
        testMethod({
          ...props,
          index: testValidIndex,
          inputString: testValidDuration,
        });
        expect(props.setUnsavedDuration).toHaveBeenCalledWith({
          ...props.unsavedDuration,
          [testValidIndex]: testValidDuration,
        });
        expect(props.setDuration).toHaveBeenCalledWith({
          ...props.duration,
          [testValidIndex]: testValidValue,
        });
      });
    });
    describe('if the passed durationString is not valid', () => {
      it('updates unsavedDuration values to 0 (the default)', () => {
        testMethod({
          ...props,
          index: testValidIndex,
          inputString: testInvalidDuration,
        });
        expect(props.setUnsavedDuration).toHaveBeenCalledWith({
          ...props.unsavedDuration,
          [testValidIndex]: testValidDuration,
        });
        expect(props.setDuration).toHaveBeenCalledWith({
          ...props.duration,
          [testValidIndex]: testValidValue,
        });
      });
    });
    describe('if the passed startTime is after (or equal to) the stored non-zero stopTime', () => {
      it('updates unsavedDuration startTime values to 1 second before stopTime', () => {
        testMethod({
          ...props,
          index: testValidIndex,
          inputString: '00:10:00',
        });
        expect(props.setUnsavedDuration).toHaveBeenCalledWith({
          ...props.unsavedDuration,
          [testValidIndex]: '00:09:59',
        });
        expect(props.setDuration).toHaveBeenCalledWith({
          ...props.duration,
          [testValidIndex]: 599000,
        });
      });
    });
    describe('if the passed stopTime is before (or equal to) the stored startTime', () => {
      it('updates unsavedDuration stopTime values to 1 second after startTime', () => {
        testMethod({
          ...props,
          index: testStopIndex,
          inputString: '00:00:22',
        });
        expect(props.setUnsavedDuration).toHaveBeenCalledWith({
          ...props.unsavedDuration,
          [testStopIndex]: '00:00:24',
        });
        expect(props.setDuration).toHaveBeenCalledWith({
          ...props.duration,
          [testStopIndex]: 24000,
        });
      });
    });
    describe('if the passed stopTime = startTime', () => {
      it('sets the startTime value less than stopTime value', () => {
        testMethod({
          ...props,
          duration: { startTime: 86399000, stopTime: 86399000 },
          unsavedDuration: { startTime: '23:59:59', stopTime: '23:59:59' },
          index: testStopIndex,
          inputString: '23:59:59',
        });
        expect(props.setUnsavedDuration).toHaveBeenCalledWith({
          startTime: '23:59:58',
          stopTime: '23:59:59',
        });
        expect(props.setDuration).toHaveBeenCalledWith({
          ...props.duration,
          startTime: 86399000 - 1000,
          stopTime: 86399000,
        });
      });
    });
  });
  describe('onDurationChange', () => {
    beforeEach(() => {
      props = {
        duration: { startTime: '00:00:00' },
        index: 'startTime',
        val: 'vAl',
      };
      testMethod = hooks.onDurationChange;
    });
    it('returns duration with no change if duration[index] does not match HH:MM:SS format', () => {
      const badChecks = [
        'ab:cd:ef', // non-digit characters
        '12:34:567', // characters past max length
      ];
      badChecks.forEach(val => expect(testMethod(props.duration, props.index, val)).toEqual(props.duration));
    });
    it('returns duration with an added \':\' after 2 characters when caret is at end', () => {
      props.duration = { startTime: '0' };
      props.val = '00';
      document.activeElement.selectionStart = props.duration[props.index].length + 1;
      expect(testMethod(props.duration, props.index, props.val)).toEqual({ startTime: '00:' });
    });
    it('returns duration with an added \':\' after 5 characters when caret is at end', () => {
      props.duration = { startTime: '00:0' };
      props.val = '00:00';
      document.activeElement.selectionStart = props.duration[props.index].length + 1;
      expect(testMethod(props.duration, props.index, props.val)).toEqual({ startTime: '00:00:' });
    });
  });
  describe('onDurationKeyDown', () => {
    beforeEach(() => {
      props = {
        duration: { startTime: '00:00:00' },
        index: 'startTime',
        event: 'eVeNt',
      };
      testMethod = hooks.onDurationKeyDown;
    });
    it('enter event: calls blur()', () => {
      props.event = { key: 'Enter' };
      const blurSpy = jest.spyOn(document.activeElement, 'blur');
      testMethod(props.duration, props.index, props.event);
      expect(blurSpy).toHaveBeenCalled();
    });
    it('backspace event: returns duration with deleted end character when that character is \':\' and caret is at end', () => {
      props.duration = { startTime: '00:' };
      props.event = { key: 'Backspace' };
      document.activeElement.selectionStart = props.duration[props.index].length;
      expect(testMethod(props.duration, props.index, props.event)).toEqual({ startTime: '00' });
    });
  });
  describe('valueFromDuration', () => {
    beforeEach(() => {
      testMethod = hooks.valueFromDuration;
    });
    it('returns 0 if given a bad duration string', () => {
      const badChecks = ['a', '00:00:1f', '0adg:00:04'];
      badChecks.forEach(dur => expect(testMethod(dur)).toEqual(0));
    });
    it('returns simple durations', () => {
      durationPairs.forEach(([val, dur]) => expect(testMethod(dur)).toEqual(val));
    });
    it('returns tricky durations, prepending zeros and expanding out sections', () => {
      trickyDurations.forEach(([dur, val]) => expect(testMethod(dur)).toEqual(val));
    });
  });
});
