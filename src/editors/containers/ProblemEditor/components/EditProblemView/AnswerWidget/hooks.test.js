import { act, renderHook } from '@testing-library/react';

import { ProblemTypeKeys } from '@src/editors/data/constants/problem';
import * as module from './hooks';

const answerWithOnlyFeedback = {
  id: 'A',
  title: 'Answer 1',
  correct: true,
  selectedFeedback: 'some feedback',
};
const answerWithoutFeedback = { id: 'A', title: 'Answer 1', correct: true };
let windowSpy;

describe('Answer Options Hooks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  describe('removeAnswer', () => {
    beforeEach(() => {
      windowSpy = jest.spyOn(window, 'window', 'get');
    });
    afterEach(() => {
      windowSpy.mockRestore();
    });
    const answer = { id: 'A', correct: false };
    it('calls deleteAnswer with the current editor content', () => {
      const deleteAnswer = jest.fn();
      windowSpy.mockImplementation(() => ({
        tinymce: { get: () => [{ id: 'answer-A', getContent: () => 'string' }] },
      }));
      module.removeAnswer({
        answer,
        deleteAnswer,
      })();
      expect(deleteAnswer).toHaveBeenCalledWith({
        id: answer.id,
        correct: answer.correct,
        editorState: {
          answers: { A: 'string' },
          hints: [],
        },
      });
    });
  });
  describe('setAnswer', () => {
    test('it calls updateAnswer', () => {
      const answer = { id: 'A' };
      const hasSingleAnswer = false;
      const updateAnswer = jest.fn();
      const payload = { random: 'string' };
      module.setAnswer({ answer, hasSingleAnswer, updateAnswer })(payload);
      expect(updateAnswer).toHaveBeenCalledWith({
        id: answer.id,
        hasSingleAnswer,
        ...payload,
      });
    });
  });
  describe('setAnswerTitle', () => {
    test('it calls updateAnswer with the input value for numeric problem', () => {
      const answer = { id: 'A' };
      const hasSingleAnswer = false;
      const updateAnswer = jest.fn();
      const setDirty = jest.fn();
      const updatedTitle = { target: { value: 'string' } };
      const problemType = 'numericalresponse';
      module.setAnswerTitle({
        answer,
        hasSingleAnswer,
        updateAnswer,
        setDirty,
        problemType,
      })(updatedTitle);
      expect(updateAnswer).toHaveBeenCalledWith({
        id: answer.id,
        hasSingleAnswer,
        title: updatedTitle.target.value,
      });
      expect(setDirty).not.toHaveBeenCalled();
    });
    test('it calls updateAnswer and setDirty for single select problem', () => {
      const answer = { id: 'A' };
      const hasSingleAnswer = false;
      const updateAnswer = jest.fn();
      const setDirty = jest.fn();
      const updatedTitle = 'string';
      const problemType = 'multiplechoiceresponse';
      module.setAnswerTitle({
        answer,
        hasSingleAnswer,
        updateAnswer,
        setDirty,
        problemType,
      })(updatedTitle, false);
      expect(updateAnswer).toHaveBeenCalledWith({
        id: answer.id,
        hasSingleAnswer,
        title: updatedTitle,
      });
      expect(setDirty).toHaveBeenCalledWith(false);
    });
  });
  describe('setSelectedFeedback', () => {
    test('it calls updateAnswer', () => {
      const answer = { id: 'A' };
      const hasSingleAnswer = false;
      const updateAnswer = jest.fn();
      const value = 'string';
      module.setSelectedFeedback({ answer, hasSingleAnswer, updateAnswer })(value);
      expect(updateAnswer).toHaveBeenCalledWith({
        id: answer.id,
        hasSingleAnswer,
        selectedFeedback: value,
      });
    });
    test('it ignores an empty value', () => {
      const updateAnswer = jest.fn();
      module.setSelectedFeedback({ answer: { id: 'A' }, hasSingleAnswer: false, updateAnswer })('');
      expect(updateAnswer).not.toHaveBeenCalled();
    });
  });
  describe('setUnselectedFeedback', () => {
    test('it calls updateAnswer', () => {
      const answer = { id: 'A' };
      const hasSingleAnswer = false;
      const updateAnswer = jest.fn();
      const value = 'string';
      module.setUnselectedFeedback({ answer, hasSingleAnswer, updateAnswer })(value);
      expect(updateAnswer).toHaveBeenCalledWith({
        id: answer.id,
        hasSingleAnswer,
        unselectedFeedback: value,
      });
    });
  });
  describe('useFeedback hook', () => {
    // The editors the feedback fields would have open, as TinyMCE lists them. This sets `window.tinymce` itself
    // rather than spying on `window`, which React needs intact to render.
    const openEditors = (editors) => {
      window.tinymce = { get: () => editors };
    };
    const render = (answer) => renderHook(() => module.useFeedback(answer));
    afterEach(() => {
      delete window.tinymce;
    });
    test('hides the feedback fields of an answer without feedback', () => {
      const { result } = render(answerWithoutFeedback);
      expect(result.current.isFeedbackVisible).toBe(false);
    });
    test('shows the feedback fields of an answer with feedback', () => {
      const { result } = render(answerWithOnlyFeedback);
      expect(result.current.isFeedbackVisible).toBe(true);
    });
    test('toggleFeedback opens and closes empty feedback fields', () => {
      const { result } = render(answerWithoutFeedback);
      openEditors([{ id: 'answer-A', getContent: () => 'string' }]);
      act(() => result.current.toggleFeedback(true));
      expect(result.current.isFeedbackVisible).toBe(true);
      act(() => result.current.toggleFeedback(false));
      expect(result.current.isFeedbackVisible).toBe(false);
    });
    test.each([
      ['selected', 'selectedFeedback-A'],
      ['unselected', 'unselectedFeedback-A'],
    ])('toggleFeedback keeps the fields open while there is %s feedback', (_, editorId) => {
      const { result } = render(answerWithoutFeedback);
      openEditors([{ id: editorId, getContent: () => 'string' }]);
      act(() => result.current.toggleFeedback(false));
      expect(result.current.isFeedbackVisible).toBe(true);
    });
  });
  describe('useAnswerContainer', () => {
    test('counts the correct answers once, on mount', () => {
      const updateField = jest.fn();
      const { rerender } = renderHook(
        ({ answers }) => module.useAnswerContainer({ answers, updateField }),
        {
          initialProps: {
            answers: [{ id: 'A', correct: true }, { id: 'B', correct: false }, { id: 'C', correct: true }],
          },
        },
      );
      expect(updateField).toHaveBeenCalledTimes(1);
      expect(updateField).toHaveBeenCalledWith({ correctAnswerCount: 2 });
      rerender({ answers: [{ id: 'A', correct: true }] });
      expect(updateField).toHaveBeenCalledTimes(1);
    });
  });
  describe('isSingleAnswerProblem()', () => {
    test('singleSelect', () => {
      expect(module.isSingleAnswerProblem(ProblemTypeKeys.SINGLESELECT)).toBe(true);
    });
    test('multiSelect', () => {
      expect(module.isSingleAnswerProblem(ProblemTypeKeys.MULTISELECT)).toBe(false);
    });
    test('dropdown', () => {
      expect(module.isSingleAnswerProblem(ProblemTypeKeys.DROPDOWN)).toBe(true);
    });
  });
});
