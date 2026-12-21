import durationStringFromValue from './durationStringFromValue';

describe('durationStringFromValue', () => {
  it('returns 00:00:00 if given a bad value', () => {
    const badChecks = ['a', '', null, -1];
    badChecks.forEach(val => expect(durationStringFromValue(val)).toEqual('00:00:00'));
  });
  it.each([
    [0, '00:00:00'],
    [5000, '00:00:05'],
    [60000, '00:01:00'],
    [3600000, '01:00:00'],
    [3665000, '01:01:05'],
  ])('translates %p milliseconds into hh:mm:ss format', (value, expected) => {
    expect(durationStringFromValue(value)).toEqual(expected);
  });
});
