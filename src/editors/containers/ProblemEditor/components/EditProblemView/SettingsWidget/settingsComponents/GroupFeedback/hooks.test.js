import { renderHook } from '@testing-library/react';
import messages from './messages';
import * as hooks from './hooks';

describe('groupFeedbackCardHooks', () => {
  // Hoisted, so each render gets the same lists and the summary effect does not loop.
  const noFeedbacks = [];
  const answers = [{ id: 'A' }, { id: 'B' }];
  let updateSettings;
  const render = (groupFeedbacks) =>
    renderHook(
      ({ value }) => hooks.groupFeedbackCardHooks(value, updateSettings, answers),
      { initialProps: { value: groupFeedbacks } },
    );

  beforeEach(() => {
    updateSettings = jest.fn();
  });
  test('summarizes no group feedback', () => {
    const { result } = render(noFeedbacks);
    expect(result.current.summary).toEqual({ message: messages.noGroupFeedbackSummary, values: {} });
  });
  test('summarizes each group feedback with the answers that still exist, following changes', () => {
    const feedbacks = [{ id: 0, answers: ['A', 'C'], feedback: 'fEEdback' }];
    const { result, rerender } = render(feedbacks);
    expect(result.current.summary).toEqual({
      message: messages.groupFeedbackSummary,
      values: { groupFeedback: ['A fEEdback\n'] },
    });
    rerender({ value: noFeedbacks });
    expect(result.current.summary).toEqual({ message: messages.noGroupFeedbackSummary, values: {} });
  });
  test('Event adds a new feedback', () => {
    const { result } = render(noFeedbacks);
    result.current.handleAdd();
    expect(updateSettings).toHaveBeenCalledWith({ groupFeedbackList: [{ id: 0, answers: [], feedback: '' }] });
  });
  test('a new feedback gets the next id', () => {
    const feedbacks = [{ id: 3, answers: [], feedback: '' }];
    const { result } = render(feedbacks);
    result.current.handleAdd();
    expect(updateSettings).toHaveBeenCalledWith({
      groupFeedbackList: [...feedbacks, { id: 4, answers: [], feedback: '' }],
    });
  });
});

describe('groupFeedbackRowHooks', () => {
  const mockId = 'iD';
  const mockAnswer = 'moCkAnsweR';
  const mockFeedback = 'mOckFEEdback';
  let groupFeedbacks;
  let output;
  let updateSettings;

  beforeEach(() => {
    updateSettings = jest.fn();
    groupFeedbacks = [{ id: mockId, answers: [mockAnswer], feedback: mockFeedback }];
  });
  describe('Show advanced settings', () => {
    beforeEach(() => {
      output = hooks.groupFeedbackRowHooks({ id: mockId, groupFeedbacks, updateSettings });
    });
    test('associate an answer with the feedback object', () => {
      const mockNewAnswer = 'nEw VAluE';
      output.handleAnswersSelectedChange({ target: { checked: true, value: mockNewAnswer } });
      expect(updateSettings).toHaveBeenCalledWith(
        { groupFeedbackList: [{ id: mockId, answers: [mockAnswer, mockNewAnswer], feedback: mockFeedback }] },
      );
    });
    test('unassociate an answer with the feedback object', () => {
      output.handleAnswersSelectedChange({ target: { checked: false, value: mockAnswer } });
      expect(updateSettings).toHaveBeenCalledWith(
        { groupFeedbackList: [{ id: mockId, answers: [], feedback: mockFeedback }] },
      );
    });
    test('update feedback text with a groupfeedback', () => {
      const mockNewFeedback = 'nEw fEedBack';
      output.handleFeedbackChange({ target: { checked: false, value: mockNewFeedback } });
      expect(updateSettings).toHaveBeenCalledWith(
        { groupFeedbackList: [{ id: mockId, answers: [mockAnswer], feedback: mockNewFeedback }] },
      );
    });
    test('Delete a Row from the list of feedbacks', () => {
      output.handleDelete();
      expect(updateSettings).toHaveBeenCalledWith(
        { groupFeedbackList: [] },
      );
    });
  });
});
