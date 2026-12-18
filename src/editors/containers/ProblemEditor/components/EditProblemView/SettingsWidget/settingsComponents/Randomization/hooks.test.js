import { renderHook } from '@testing-library/react';
import { RandomizationTypes, RandomizationTypesKeys } from '@src/editors/data/constants/problem';
import * as hooks from './hooks';

describe('useRandomizationSettingStatus', () => {
  let updateSettings;
  const render = (randomization) =>
    renderHook(
      ({ value }) => hooks.useRandomizationSettingStatus({ randomization: value, updateSettings }),
      { initialProps: { value: randomization } },
    );

  beforeEach(() => {
    updateSettings = jest.fn();
  });

  test('summarizes an unset randomization as never', () => {
    const { result } = render(null);
    expect(result.current.summary).toEqual({ message: RandomizationTypes[RandomizationTypesKeys.NEVER] });
  });
  test('summarizes the randomization, following changes', () => {
    const { result, rerender } = render(RandomizationTypesKeys.ALWAYS);
    expect(result.current.summary).toEqual({ message: RandomizationTypes[RandomizationTypesKeys.ALWAYS] });
    rerender({ value: RandomizationTypesKeys.PERSTUDENT });
    expect(result.current.summary).toEqual({ message: RandomizationTypes[RandomizationTypesKeys.PERSTUDENT] });
  });
  test('handleChange saves the picked randomization', () => {
    const { result } = render(RandomizationTypesKeys.ALWAYS);
    result.current.handleChange({ target: { value: RandomizationTypesKeys.ONRESET } });
    expect(updateSettings).toHaveBeenCalledWith({ randomization: RandomizationTypesKeys.ONRESET });
  });
});
