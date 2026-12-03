import { useEffect } from 'react';

import { MockUseState } from '../../../../../testUtils';
import { ProblemTypeKeys } from '../../../../../data/constants/problem';
// This 'module' self-import hack enables mocking during tests.
// See src/editors/decisions/0005-internal-editor-testability-decisions.md. The whole approach to how hooks are tested
// should be re-thought and cleaned up to avoid this pattern.
// eslint-disable-next-line import/no-self-import
import * as module from './hooks';

jest.mock('react', () => {
  const updateState = jest.fn();
  return {
    useEffect: jest.fn(),
    useState: jest.fn(val => [{ state: val }, (newVal) => updateState({ val, newVal })]),
  };
});
jest.mock('@edx/frontend-platform/i18n', () => ({
  defineMessages: m => m,
}));
const state = new MockUseState(module);

let output;
const answerWithOnlyFeedback = {
  id: 'A',
  title: 'Answer 1',
  correct: true,
  selectedFeedback: 'some feedback',
};
let windowSpy;

describe('Answer Options Hooks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  describe('state hooks', () => {
    state.testGetter(state.keys.isFeedbackVisible);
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
    beforeEach(() => {
      state.mock();
      windowSpy = jest.spyOn(window, 'window', 'get');
    });
    afterEach(() => {
      state.restore();
      windowSpy.mockRestore();
    });
    test('default state is false', () => {
      output = module.useFeedback(answerWithOnlyFeedback);
      expect(output.isFeedbackVisible).toBeFalsy();
    });
    test('when useEffect triggers, isFeedbackVisible is set to true', () => {
      const key = state.keys.isFeedbackVisible;
      output = module.useFeedback(answerWithOnlyFeedback);
      expect(state.setState[key]).not.toHaveBeenCalled();
      const [cb] = useEffect.mock.calls[0];
      cb();
      expect(state.setState[key]).toHaveBeenCalledWith(true);
    });
    test('toggleFeedback with selected feedback', () => {
      const key = state.keys.isFeedbackVisible;
      output = module.useFeedback(answerWithOnlyFeedback);
      windowSpy.mockImplementation(() => ({
        tinymce: { get: () => [{ id: 'selectedFeedback-A', getContent: () => 'string' }] },
      }));
      output.toggleFeedback(false);
      expect(state.setState[key]).toHaveBeenCalledWith(true);
    });
    test('toggleFeedback with unselected feedback', () => {
      const key = state.keys.isFeedbackVisible;
      output = module.useFeedback(answerWithOnlyFeedback);
      windowSpy.mockImplementation(() => ({
        tinymce: { get: () => [{ id: 'unselectedFeedback-A', getContent: () => 'string' }] },
      }));
      output.toggleFeedback(false);
      expect(state.setState[key]).toHaveBeenCalledWith(true);
    });
    test('toggleFeedback with unselected feedback', () => {
      const key = state.keys.isFeedbackVisible;
      output = module.useFeedback(answerWithOnlyFeedback);
      windowSpy.mockImplementation(() => ({
        tinymce: { get: () => [{ id: 'answer-A', getContent: () => 'string' }] },
      }));
      output.toggleFeedback(false);
      expect(state.setState[key]).toHaveBeenCalledWith(false);
    });
  });
  describe('useAnswerContainer', () => {
    test('counts the correct answers once, on mount', () => {
      const updateField = jest.fn();
      module.useAnswerContainer({
        answers: [{ id: 'A', correct: true }, { id: 'B', correct: false }, { id: 'C', correct: true }],
        updateField,
      });
      const [cb, deps] = useEffect.mock.calls[0];
      expect(deps).toEqual([]);
      cb();
      expect(updateField).toHaveBeenCalledWith({ correctAnswerCount: 2 });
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
