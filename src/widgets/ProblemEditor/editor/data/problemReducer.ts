/**
 * Form state for the problem being edited, and the reducer that changes it.
 *
 * It is held by `ProblemStateProvider`
 * (`../ProblemStateContext.tsx`), which seeds it from the block data when the editor opens.
 */
import { has } from 'lodash';

import { ProblemTypeKeys } from '@src/editors/data/constants/problem';
import {
  type AdvancedProblemType,
  type GradingMethodKey,
  GradingMethodKeys,
  type ProblemType,
  RichTextProblems,
} from './constants';
import { indexToLetterMap } from './OLXParser';
import {
  ToleranceTypes,
} from '../components/EditProblemView/SettingsWidget/settingsComponents/Tolerance/constants';

export interface ProblemSettings {
  randomization: any;
  scoring: {
    weight: number;
    attempts: { unlimited: boolean; number: number | null; };
    gradingMethod: GradingMethodKey;
  };
  hints: any[];
  timeBetween: number;
  showAnswer: {
    on: string;
    afterAttempts: number;
  };
  showResetButton: boolean | null;
  solutionExplanation: string;
  tolerance: {
    value: number | null;
    type: 'Percent' | 'Number' | 'None';
  };
  [otherKey: string]: any;
}

export interface ProblemState {
  /** Has the user made changes to this problem since opening the editor? */
  isDirty: boolean;
  rawOLX: string;
  rawMarkdown: string;
  problemType: null | ProblemType | AdvancedProblemType;
  /** Is the "markdown" editor currently active (as opposed to visual or advanced editors) */
  isMarkdownEditorEnabled: boolean;
  question: string;
  answers: any[];
  correctAnswerCount: number;
  groupFeedbackList: any[];
  generalFeedback: string;
  additionalAttributes: Record<string, any>;
  /** The course defaults for new problems, camel-cased (`maxAttempts`, `showanswer`, ...) */
  defaultSettings: Record<string, any>;
  settings: ProblemSettings;
  [otherKey: string]: any;
}

export const initialProblemState: ProblemState = {
  rawOLX: '',
  rawMarkdown: '',
  isMarkdownEditorEnabled: false,
  problemType: null,
  question: '',
  answers: [],
  correctAnswerCount: 0,
  groupFeedbackList: [],
  generalFeedback: '',
  additionalAttributes: {},
  defaultSettings: {},
  isDirty: false,
  settings: {
    randomization: null,
    scoring: {
      weight: 1,
      attempts: {
        unlimited: true,
        number: null,
      },
      gradingMethod: GradingMethodKeys.LAST_SCORE,
    },
    hints: [],
    timeBetween: 0,
    showAnswer: {
      on: '',
      afterAttempts: 0,
    },
    showResetButton: null,
    solutionExplanation: '',
    tolerance: {
      value: null,
      type: ToleranceTypes.none.type,
    },
  },
};

export interface UpdateAnswerPayload {
  id: string;
  /** If true and `correct` is being set, every other answer is marked incorrect. */
  hasSingleAnswer?: boolean;
  [field: string]: any;
}

export interface DeleteAnswerPayload {
  id: string;
  correct: boolean;
  /** What `fetchEditorContent()` returned just before the delete: the current text of the TinyMCE editors. */
  editorState: any;
}

export interface LoadPayload {
  settings: Partial<ProblemSettings>;
  [field: string]: any;
}

export interface TypeSelectionDefaults {
  maxAttempts?: number | null;
  showanswer?: string;
  showResetButton?: boolean | null;
  [otherKey: string]: any;
}

export type ProblemAction =
  | { type: 'updateField'; payload: Partial<ProblemState>; }
  | { type: 'updateQuestion'; payload: string; }
  | { type: 'updateAnswer'; payload: UpdateAnswerPayload; }
  | { type: 'deleteAnswer'; payload: DeleteAnswerPayload; }
  | { type: 'addAnswer'; }
  | { type: 'addAnswerRange'; }
  | { type: 'updateSettings'; payload: Partial<ProblemSettings>; }
  | { type: 'load'; payload: LoadPayload; }
  | { type: 'setEnableTypeSelection'; payload: TypeSelectionDefaults; }
  | { type: 'setDirty'; payload: boolean; };

/** Action creators, named after the old `actions.problem.*`. */
export const problemActions = {
  updateField: (payload: Partial<ProblemState>): ProblemAction => ({ type: 'updateField', payload }),
  updateQuestion: (payload: string): ProblemAction => ({ type: 'updateQuestion', payload }),
  updateAnswer: (payload: UpdateAnswerPayload): ProblemAction => ({ type: 'updateAnswer', payload }),
  deleteAnswer: (payload: DeleteAnswerPayload): ProblemAction => ({ type: 'deleteAnswer', payload }),
  addAnswer: (): ProblemAction => ({ type: 'addAnswer' }),
  addAnswerRange: (): ProblemAction => ({ type: 'addAnswerRange' }),
  updateSettings: (payload: Partial<ProblemSettings>): ProblemAction => ({ type: 'updateSettings', payload }),
  load: (payload: LoadPayload): ProblemAction => ({ type: 'load', payload }),
  setEnableTypeSelection: (payload: TypeSelectionDefaults): ProblemAction => ({
    type: 'setEnableTypeSelection',
    payload,
  }),
  setDirty: (payload: boolean): ProblemAction => ({ type: 'setDirty', payload }),
};

const nextAlphaId = (lastId: string) => String.fromCharCode(lastId.charCodeAt(0) + 1);

const getTinyMceEditor = (editorId: string) => (window as any).tinymce?.get(editorId);

const updateAnswer = (state: ProblemState, payload: UpdateAnswerPayload): ProblemState => {
  const { id, hasSingleAnswer, ...answer } = payload;
  let { correctAnswerCount } = state;
  const answers = state.answers.map(obj => {
    if (obj.id === id) {
      if (has(answer, 'correct') && payload.correct) {
        correctAnswerCount += 1;
      }
      if (has(answer, 'correct') && payload.correct === false && correctAnswerCount > 0) {
        correctAnswerCount -= 1;
      }
      return { ...obj, ...answer };
    }
    // set other answers as incorrect if problem only has one answer correct
    // and changes object include correct key change
    if (hasSingleAnswer && has(answer, 'correct') && obj.correct) {
      return { ...obj, correct: false };
    }
    return obj;
  });
  return {
    ...state,
    correctAnswerCount,
    answers,
    isDirty: true,
  };
};

/**
 * Removes an answer and moves the ones after it up a letter. The TinyMCE editors keep their own content, so the
 * moved answers' editors are given the text of the answer they now show. (This touches the TinyMCE editors as a
 * side effect. Setting the same content twice is harmless if React calls it twice.)
 */
const deleteAnswer = (state: ProblemState, payload: DeleteAnswerPayload): ProblemState => {
  const { id, correct, editorState } = payload;
  if (state.answers.length === 1) {
    return {
      ...state,
      correctAnswerCount: state.problemType === ProblemTypeKeys.NUMERIC ? 1 : 0,
      isDirty: true,
      answers: [{
        id: 'A',
        title: '',
        selectedFeedback: '',
        unselectedFeedback: '',
        correct: state.problemType === ProblemTypeKeys.NUMERIC,
        isAnswerRange: false,
      }],
    };
  }
  const answers = state.answers.filter(obj => obj.id !== id).map((answer, index) => {
    const newId = indexToLetterMap[index];
    if (answer.id === newId) {
      return answer;
    }
    let newAnswer = {
      ...answer,
      id: newId,
      selectedFeedback: editorState.selectedFeedback ? editorState.selectedFeedback[answer.id] : '',
      unselectedFeedback: editorState.unselectedFeedback ? editorState.unselectedFeedback[answer.id] : '',
    };
    if (RichTextProblems.includes(state.problemType as any)) {
      newAnswer = {
        ...newAnswer,
        title: editorState.answers[answer.id],
      };
      getTinyMceEditor(`answer-${newId}`)?.setContent(newAnswer.title ?? '');
    }
    // Note: The following assumes selectedFeedback and unselectedFeedback is using ExpandedTextArea
    //   Content only needs to be set here when the 'next' feedback fields are shown.
    getTinyMceEditor(`selectedFeedback-${newId}`)?.setContent(newAnswer.selectedFeedback ?? '');
    getTinyMceEditor(`unselectedFeedback-${newId}`)?.setContent(newAnswer.unselectedFeedback ?? '');
    return newAnswer;
  });
  const groupFeedbackList = state.groupFeedbackList.map(feedback => {
    const newAnswers = feedback.answers.filter(obj => obj !== id).map(letter => {
      if (letter.charCodeAt(0) > id.charCodeAt(0)) {
        return String.fromCharCode(letter.charCodeAt(0) - 1);
      }
      return letter;
    });
    return { ...feedback, answers: newAnswers };
  });
  return {
    ...state,
    answers,
    correctAnswerCount: correct ? state.correctAnswerCount - 1 : state.correctAnswerCount,
    groupFeedbackList,
    isDirty: true,
  };
};

const addAnswer = (state: ProblemState): ProblemState => {
  const currAnswers = state.answers;
  if (currAnswers.length >= indexToLetterMap.length) {
    return state;
  }
  const newOption = {
    id: currAnswers.length ? nextAlphaId(currAnswers[currAnswers.length - 1].id) : 'A',
    title: '',
    selectedFeedback: '',
    unselectedFeedback: '',
    correct: state.problemType === ProblemTypeKeys.NUMERIC,
    isAnswerRange: false,
  };
  let { correctAnswerCount } = state;
  if (state.problemType === ProblemTypeKeys.NUMERIC) {
    correctAnswerCount += 1;
  }
  return {
    ...state,
    correctAnswerCount,
    isDirty: true,
    answers: [...currAnswers, newOption],
  };
};

const addAnswerRange = (state: ProblemState): ProblemState => ({
  ...state,
  // As you may only have one answer range at a time, overwrite the answer object.
  correctAnswerCount: 1,
  answers: [{
    id: 'A',
    title: '',
    selectedFeedback: '',
    unselectedFeedback: '',
    correct: state.problemType === ProblemTypeKeys.NUMERIC,
    isAnswerRange: true,
  }],
  isDirty: true,
});

const load = (state: ProblemState, { settings: { scoring, showAnswer, ...settings }, ...payload }: LoadPayload) => ({
  ...state,
  settings: {
    ...state.settings,
    scoring: { ...state.settings.scoring, ...scoring },
    showAnswer: { ...state.settings.showAnswer, ...showAnswer },
    ...settings,
  },
  ...payload,
});

const setEnableTypeSelection = (state: ProblemState, payload: TypeSelectionDefaults): ProblemState => {
  const { maxAttempts, showanswer, showResetButton } = payload;
  const attempts = { number: maxAttempts as number | null, unlimited: false };
  return {
    ...state,
    settings: {
      ...state.settings,
      scoring: { ...state.settings.scoring, attempts },
      showAnswer: { ...state.settings.showAnswer, on: showanswer as string },
      showResetButton: showResetButton as boolean | null,
    },
    problemType: null,
  };
};

export const problemReducer = (state: ProblemState, action: ProblemAction): ProblemState => {
  switch (action.type) {
    case 'updateField':
      return { ...state, ...action.payload };
    case 'updateQuestion':
      return { ...state, question: action.payload, isDirty: true };
    case 'updateAnswer':
      return updateAnswer(state, action.payload);
    case 'deleteAnswer':
      return deleteAnswer(state, action.payload);
    case 'addAnswer':
      return addAnswer(state);
    case 'addAnswerRange':
      return addAnswerRange(state);
    case 'updateSettings':
      return { ...state, settings: { ...state.settings, ...action.payload }, isDirty: true };
    case 'load':
      return load(state, action.payload);
    case 'setEnableTypeSelection':
      return setEnableTypeSelection(state, action.payload);
    case 'setDirty':
      return { ...state, isDirty: action.payload };
    default:
      return state;
  }
};
