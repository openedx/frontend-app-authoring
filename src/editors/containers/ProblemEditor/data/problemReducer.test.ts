import { ProblemTypeKeys } from '@src/editors/data/constants/problem';
import {
  initialProblemState,
  problemActions as actions,
  problemReducer as reducer,
  type ProblemState,
} from './problemReducer';

const testingState: ProblemState = {
  ...initialProblemState,
  arbitraryField: 'arbitrary',
};

const blankAnswer = {
  id: 'A',
  correct: false,
  selectedFeedback: '',
  title: '',
  isAnswerRange: false,
  unselectedFeedback: '',
};

describe('problemReducer', () => {
  it('ignores unknown actions', () => {
    expect(reducer(testingState, { type: 'unknown' } as any)).toBe(testingState);
  });

  describe('updateQuestion', () => {
    it('sets the question and marks the problem dirty', () => {
      expect(reducer(testingState, actions.updateQuestion('roll for initiative'))).toEqual({
        ...testingState,
        isDirty: true,
        question: 'roll for initiative',
      });
    });
  });

  describe('setEnableTypeSelection', () => {
    it('applies the defaults and sets problemType to null', () => {
      const payload = {
        maxAttempts: 1,
        showanswer: 'finished',
        showResetButton: false,
      };
      expect(reducer(testingState, actions.setEnableTypeSelection(payload))).toEqual({
        ...testingState,
        settings: {
          ...testingState.settings,
          scoring: {
            ...testingState.settings.scoring,
            attempts: { number: 1, unlimited: false },
          },
          showAnswer: { ...testingState.settings.showAnswer, on: payload.showanswer },
          showResetButton: payload.showResetButton,
        },
        problemType: null,
      });
    });
  });

  describe('load', () => {
    it('merges scoring and showAnswer into the current settings and sets the other fields', () => {
      const result = reducer(
        testingState,
        actions.load({
          problemType: ProblemTypeKeys.SINGLESELECT,
          question: 'q',
          settings: {
            scoring: { weight: 2 } as any,
            showAnswer: { on: 'always' } as any,
            timeBetween: 5,
          },
        }),
      );
      expect(result).toEqual({
        ...testingState,
        problemType: ProblemTypeKeys.SINGLESELECT,
        question: 'q',
        settings: {
          ...testingState.settings,
          scoring: { ...testingState.settings.scoring, weight: 2 },
          showAnswer: { ...testingState.settings.showAnswer, on: 'always' },
          timeBetween: 5,
        },
      });
    });
  });

  describe('updateField', () => {
    it('sets the given fields without marking the problem dirty', () => {
      const payload = { problemType: 'soMePRoblEMtYPe' } as any;
      expect(reducer(testingState, actions.updateField(payload))).toEqual({
        ...testingState,
        ...payload,
      });
    });
  });

  describe('updateSettings', () => {
    it('merges the given settings', () => {
      const payload = { hints: ['soMehInt'] };
      expect(reducer(testingState, actions.updateSettings(payload))).toEqual({
        ...testingState,
        isDirty: true,
        settings: {
          ...testingState.settings,
          ...payload,
        },
      });
    });
  });

  describe('addAnswer', () => {
    it('adds a blank answer', () => {
      expect(reducer({ ...testingState, problemType: 'choiceresponse' }, actions.addAnswer())).toEqual({
        ...testingState,
        problemType: 'choiceresponse',
        isDirty: true,
        answers: [blankAnswer],
      });
    });
    it('adds the next letter', () => {
      const state = { ...testingState, answers: [{ ...blankAnswer }] };
      expect(reducer(state, actions.addAnswer()).answers.map(answer => answer.id)).toEqual(['A', 'B']);
    });
    it('adds a correct answer for numeric input', () => {
      const numericTestState = {
        ...testingState,
        problemType: ProblemTypeKeys.NUMERIC,
        correctAnswerCount: 0,
      };
      expect(reducer(numericTestState, actions.addAnswer())).toEqual({
        ...numericTestState,
        correctAnswerCount: 1,
        isDirty: true,
        answers: [{ ...blankAnswer, correct: true }],
      });
    });
    it('does nothing once every letter is used', () => {
      const answers = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(id => ({ ...blankAnswer, id }));
      const state = { ...testingState, answers };
      expect(reducer(state, actions.addAnswer())).toBe(state);
    });
  });

  describe('addAnswerRange', () => {
    it('replaces the answers with an answer range', () => {
      expect(reducer({ ...testingState, problemType: ProblemTypeKeys.NUMERIC }, actions.addAnswerRange())).toEqual({
        ...testingState,
        correctAnswerCount: 1,
        isDirty: true,
        problemType: ProblemTypeKeys.NUMERIC,
        answers: [{ ...blankAnswer, correct: true, isAnswerRange: true }],
      });
    });
  });

  describe('updateAnswer', () => {
    it('sets the answer and counts it as correct', () => {
      expect(reducer(
        { ...testingState, answers: [{ id: 'A', correct: false }] },
        actions.updateAnswer({ id: 'A', correct: true }),
      )).toEqual({
        ...testingState,
        correctAnswerCount: 1,
        isDirty: true,
        answers: [{ id: 'A', correct: true }],
      });
    });
    it('uncounts an answer marked incorrect', () => {
      const result = reducer(
        { ...testingState, correctAnswerCount: 1, answers: [{ id: 'A', correct: true }] },
        actions.updateAnswer({ id: 'A', correct: false }),
      );
      expect(result.correctAnswerCount).toEqual(0);
      expect(result.answers).toEqual([{ id: 'A', correct: false }]);
    });
    it('marks the other answers incorrect when the problem has a single answer', () => {
      const result = reducer(
        {
          ...testingState,
          correctAnswerCount: 1,
          answers: [{ id: 'A', correct: true }, { id: 'B', correct: false }],
        },
        actions.updateAnswer({ id: 'B', correct: true, hasSingleAnswer: true }),
      );
      expect(result.answers).toEqual([{ id: 'A', correct: false }, { id: 'B', correct: true }]);
    });
  });

  describe('deleteAnswer', () => {
    let windowSpy: jest.SpyInstance;
    beforeEach(() => {
      windowSpy = jest.spyOn(window, 'window', 'get');
    });
    afterEach(() => {
      windowSpy.mockRestore();
    });
    const noEditors = () => windowSpy.mockImplementation(() => ({ tinymce: { get: () => null } }) as any);

    it('sets a default when deleting the last answer', () => {
      noEditors();
      expect(reducer(
        { ...testingState, correctAnswerCount: 0, answers: [{ id: 'A', correct: false }] },
        actions.deleteAnswer({ id: 'A', correct: false, editorState: 'empty' }),
      )).toEqual({
        ...testingState,
        isDirty: true,
        correctAnswerCount: 0,
        answers: [blankAnswer],
      });
    });
    it('sets answers and correctAnswerCount', () => {
      noEditors();
      expect(reducer(
        {
          ...testingState,
          correctAnswerCount: 1,
          answers: [{ id: 'A', correct: false }, { id: 'B', correct: true }],
        },
        actions.deleteAnswer({ id: 'A', correct: false, editorState: { answers: { A: 'mockA' } } }),
      )).toEqual({
        ...testingState,
        correctAnswerCount: 1,
        isDirty: true,
        answers: [{
          id: 'A',
          correct: true,
          selectedFeedback: '',
          unselectedFeedback: '',
        }],
      });
    });
    it('decrements correctAnswerCount when deleting a correct answer', () => {
      noEditors();
      const result = reducer(
        {
          ...testingState,
          correctAnswerCount: 1,
          answers: [{ id: 'A', correct: true }, { id: 'B', correct: false }],
        },
        actions.deleteAnswer({ id: 'A', correct: true, editorState: {} }),
      );
      expect(result.correctAnswerCount).toEqual(0);
    });
    it('uses the editor content as the title for rich text problems', () => {
      const setContent = jest.fn();
      windowSpy.mockImplementation(() =>
        ({
          tinymce: {
            get: (id: string) => ({ 'answer-A': { setContent }, 'answer-B': { setContent } })[id],
          },
        }) as any
      );
      expect(reducer(
        {
          ...testingState,
          problemType: ProblemTypeKeys.SINGLESELECT,
          correctAnswerCount: 1,
          answers: [{ id: 'A', correct: false }, { id: 'B', correct: true }],
        },
        actions.deleteAnswer({
          id: 'A',
          correct: false,
          editorState: { answers: { A: 'editorAnsA', B: 'editorAnsB' } },
        }),
      )).toEqual({
        ...testingState,
        problemType: ProblemTypeKeys.SINGLESELECT,
        isDirty: true,
        correctAnswerCount: 1,
        answers: [{
          id: 'A',
          correct: true,
          title: 'editorAnsB',
          selectedFeedback: '',
          unselectedFeedback: '',
        }],
      });
    });
    it('takes selectedFeedback and unselectedFeedback from the editor content', () => {
      noEditors();
      expect(reducer(
        {
          ...testingState,
          correctAnswerCount: 1,
          answers: [{ id: 'A', correct: false }, { id: 'B', correct: true }],
        },
        actions.deleteAnswer({
          id: 'A',
          correct: false,
          editorState: {
            answers: { A: 'editorAnsA', B: 'editorAnsB' },
            selectedFeedback: { A: 'editSelFA', B: 'editSelFB' },
            unselectedFeedback: { A: 'editUnselFA', B: 'editUnselFB' },
          },
        }),
      )).toEqual({
        ...testingState,
        correctAnswerCount: 1,
        isDirty: true,
        answers: [{
          id: 'A',
          correct: true,
          selectedFeedback: 'editSelFB',
          unselectedFeedback: 'editUnselFB',
        }],
      });
    });
    it('sets the content of the editors that now show another answer', () => {
      const editors = {
        'answer-A': { setContent: jest.fn() },
        'selectedFeedback-A': { setContent: jest.fn() },
        'unselectedFeedback-A': { setContent: jest.fn() },
      };
      windowSpy.mockImplementation(() => ({ tinymce: { get: (id: string) => editors[id] } }) as any);
      reducer(
        {
          ...testingState,
          problemType: ProblemTypeKeys.SINGLESELECT,
          correctAnswerCount: 1,
          answers: [{ id: 'A', correct: false }, { id: 'B', correct: true }],
        },
        actions.deleteAnswer({
          id: 'A',
          correct: false,
          editorState: {
            answers: { A: 'editorAnsA', B: 'editorAnsB' },
            selectedFeedback: { A: 'editSelFA', B: 'editSelFB' },
            unselectedFeedback: { A: 'editUnselFA', B: 'editUnselFB' },
          },
        }),
      );
      expect(editors['answer-A'].setContent).toHaveBeenCalledWith('editorAnsB');
      expect(editors['selectedFeedback-A'].setContent).toHaveBeenCalledWith('editSelFB');
      expect(editors['unselectedFeedback-A'].setContent).toHaveBeenCalledWith('editUnselFB');
    });
    it('removes the deleted answer from the group feedback and moves the later letters up', () => {
      noEditors();
      expect(reducer(
        {
          ...testingState,
          correctAnswerCount: 1,
          answers: [{ id: 'A', correct: false }, { id: 'B', correct: true }, { id: 'C', correct: false }],
          groupFeedbackList: [{ id: 0, answers: ['A', 'C'], feedback: 'fake feedback' }],
        },
        actions.deleteAnswer({ id: 'A', correct: false, editorState: { answer: { A: 'a', B: 'b' } } }),
      )).toEqual({
        ...testingState,
        correctAnswerCount: 1,
        isDirty: true,
        answers: [
          { id: 'A', correct: true, selectedFeedback: '', unselectedFeedback: '' },
          { id: 'B', correct: false, selectedFeedback: '', unselectedFeedback: '' },
        ],
        groupFeedbackList: [{ id: 0, answers: ['B'], feedback: 'fake feedback' }],
      });
    });
    it('replaces a deleted answer range with a blank answer', () => {
      noEditors();
      expect(reducer(
        {
          ...testingState,
          problemType: ProblemTypeKeys.NUMERIC,
          correctAnswerCount: 1,
          answers: [{ ...blankAnswer, isAnswerRange: true }],
        },
        actions.deleteAnswer({ id: 'A', correct: true, editorState: 'mockEditoRStAte' }),
      )).toEqual({
        ...testingState,
        problemType: ProblemTypeKeys.NUMERIC,
        correctAnswerCount: 1,
        isDirty: true,
        answers: [{ ...blankAnswer, correct: true }],
      });
    });
  });

  describe('setDirty', () => {
    it('sets the isDirty flag', () => {
      expect(reducer({ ...testingState, isDirty: true }, actions.setDirty(false))).toEqual({
        ...testingState,
        isDirty: false,
      });
    });
  });
});
