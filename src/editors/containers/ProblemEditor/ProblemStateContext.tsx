import React from 'react';

import {
  problemActions,
  problemReducer,
  type DeleteAnswerPayload,
  type ProblemSettings,
  type ProblemState,
  type UpdateAnswerPayload,
} from './data/problemReducer';
import { getAdvancedEditorFields, getMarkdownEditorFields } from './data/loadProblem';

type EditorRef = { current?: any; } | null | undefined;

export interface ProblemStateContextValue {
  /** The problem as it is being edited */
  state: ProblemState;
  /**
   * The latest state, for callbacks that run later (saving, switching editors) and must not use the state from
   * the render they were created in.
   */
  getState: () => ProblemState;
  updateField: (fields: Partial<ProblemState>) => void;
  updateQuestion: (question: string) => void;
  updateAnswer: (payload: UpdateAnswerPayload) => void;
  deleteAnswer: (payload: DeleteAnswerPayload) => void;
  addAnswer: () => void;
  addAnswerRange: () => void;
  updateSettings: (settings: Partial<ProblemSettings>) => void;
  setDirty: (isDirty: boolean) => void;
  /** Converts the problem to raw OLX (from the visual or markdown editor) and shows the advanced editor. */
  switchToAdvancedEditor: (editorRef: EditorRef) => void;
  switchToMarkdownEditor: () => void;
  /** `editorType` is "advanced" or "markdown" */
  switchEditor: (editorType: string, editorRef: EditorRef) => void;
}

const context = React.createContext<ProblemStateContextValue | undefined>(undefined);

/** The problem editor's form state. Use it under `<ProblemStateProvider>`. */
export function useProblemState(): ProblemStateContextValue {
  const ctx = React.useContext(context);
  if (ctx === undefined) {
    /* istanbul ignore next */
    throw new Error('This component needs to be wrapped in <ProblemStateProvider>');
  }
  return ctx;
}

/**
 * Holds the state of the problem being edited, seeded from `initialState` when it mounts (see
 * `buildInitialProblemState()`). It unmounts with the editor, so nothing carries over to the next one.
 */
export const ProblemStateProvider: React.FC<{ initialState: ProblemState; children: React.ReactNode; }> = ({
  initialState,
  children,
}) => {
  const [state, dispatch] = React.useReducer(problemReducer, initialState);
  const stateRef = React.useRef(state);
  stateRef.current = state;

  const actions = React.useMemo(() => {
    const getState = () => stateRef.current;
    const updateField = (fields: Partial<ProblemState>) => dispatch(problemActions.updateField(fields));
    const switchToAdvancedEditor = (editorRef: EditorRef) => {
      updateField(getAdvancedEditorFields(getState(), editorRef));
    };
    const switchToMarkdownEditor = () => updateField(getMarkdownEditorFields());
    return {
      getState,
      updateField,
      updateQuestion: (question: string) => dispatch(problemActions.updateQuestion(question)),
      updateAnswer: (payload: UpdateAnswerPayload) => dispatch(problemActions.updateAnswer(payload)),
      deleteAnswer: (payload: DeleteAnswerPayload) => dispatch(problemActions.deleteAnswer(payload)),
      addAnswer: () => dispatch(problemActions.addAnswer()),
      addAnswerRange: () => dispatch(problemActions.addAnswerRange()),
      updateSettings: (settings: Partial<ProblemSettings>) => dispatch(problemActions.updateSettings(settings)),
      setDirty: (isDirty: boolean) => dispatch(problemActions.setDirty(isDirty)),
      switchToAdvancedEditor,
      switchToMarkdownEditor,
      switchEditor: (editorType: string, editorRef: EditorRef) => {
        if (editorType === 'advanced') {
          switchToAdvancedEditor(editorRef);
        } else {
          switchToMarkdownEditor();
        }
      },
    };
  }, []);

  const value = React.useMemo(() => ({ state, ...actions }), [state, actions]);
  return <context.Provider value={value}>{children}</context.Provider>;
};
