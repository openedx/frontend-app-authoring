import { renderHook } from '@testing-library/react';
import messages from './messages';
import * as hooks from './hooks';

describe('generalFeedbackHooks', () => {
  let updateSettings;
  const render = (generalFeedback) =>
    renderHook(
      ({ value }) => hooks.generalFeedbackHooks(value, updateSettings),
      { initialProps: { value: generalFeedback } },
    );

  beforeEach(() => {
    updateSettings = jest.fn();
  });

  test('summarizes missing feedback with a message', () => {
    const { result } = render('');
    expect(result.current.summary).toEqual({ message: messages.noGeneralFeedbackSummary, values: {}, intl: true });
  });
  test('summarizes feedback with the feedback itself, following changes', () => {
    const { result, rerender } = render('sOmE_vAlUe');
    expect(result.current.summary).toEqual({ message: 'sOmE_vAlUe', values: {}, intl: false });
    rerender({ value: '' });
    expect(result.current.summary).toEqual({ message: messages.noGeneralFeedbackSummary, values: {}, intl: true });
  });
  test('handleChange saves the typed feedback', () => {
    const { result } = render('sOmE_vAlUe');
    result.current.handleChange({ target: { value: 'sOmE_otheR_ValUe' } });
    expect(updateSettings).toHaveBeenCalledWith({ generalFeedback: 'sOmE_otheR_ValUe' });
  });
});
