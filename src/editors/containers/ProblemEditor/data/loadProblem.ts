/**
 * Pure functions that build the problem editor's state from the block data, and the state changes made when the
 * user picks a problem type or switches editors.
 */
import { get, isEmpty } from 'lodash';

import { camelizeKeys, convertMarkdownToXml, snakeCaseKeys } from '@src/editors/utils';
import {
  AdvanceProblemKeys,
  AdvanceProblems,
  getAdvanceProblems,
  getProblemTypes,
  ProblemTypeKeys,
  ProblemTypes,
} from '@src/editors/data/constants/problem';
import type { EditorBlock } from '@src/editors/data/apiHooks';
import { fetchEditorContent } from '../components/EditProblemView/hooks';
import { OLXParser } from './OLXParser';
import ReactStateOLXParser from './ReactStateOLXParser';
import { parseSettings } from './SettingsParser';
import { initialProblemState, problemActions, problemReducer, type ProblemState } from './problemReducer';

type FormatMessage = (descriptor: any, values?: any) => string;

/** True for `<problem></problem>` and `<problem/>`: a new problem, whose type the user has yet to pick. */
export const isBlankProblem = ({ rawOLX }: { rawOLX: string; }): boolean => (
  ['<problem></problem>', '<problem/>'].includes(rawOLX.replace(/\s/g, ''))
);

/**
 * Parses the problem's OLX and settings into editor state. Problems the visual editor cannot show (and OLX that
 * fails to parse) come back as advanced problems, to be edited as raw OLX.
 */
export const getDataFromOlx = ({
  rawOLX,
  rawSettings,
  defaultSettings,
}: {
  rawOLX: string;
  rawSettings: Record<string, any>;
  defaultSettings: Record<string, any>;
}): Record<string, any> => {
  let parsedProblem;
  try {
    const olxParser = new OLXParser(rawOLX);
    parsedProblem = olxParser.getParsedOLXData();
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('The Problem Could Not Be Parsed from OLX. redirecting to Advanced editor.', error);
    return { problemType: ProblemTypeKeys.ADVANCED, rawOLX, settings: parseSettings(rawSettings, defaultSettings) };
  }
  if (parsedProblem?.problemType === ProblemTypeKeys.ADVANCED) {
    return { problemType: ProblemTypeKeys.ADVANCED, rawOLX, settings: parseSettings(rawSettings, defaultSettings) };
  }
  const { settings, ...data } = parsedProblem;
  const parsedSettings = { ...settings, ...parseSettings(rawSettings, defaultSettings) };
  if (!isEmpty(rawOLX) && !isEmpty(data)) {
    return { ...data, rawOLX, settings: parsedSettings };
  }
  return { settings: parsedSettings };
};

/**
 * Loads a problem into `state`: a blank problem leaves the type unset (so the type selection shows) with the course
 * defaults applied, anything else is parsed with `getDataFromOlx()`. `defaultSettings` are snake-cased.
 */
export const loadProblem = (state: ProblemState, {
  rawOLX,
  rawSettings,
  defaultSettings,
  isMarkdownEditorEnabled,
}: {
  rawOLX: string;
  rawSettings: Record<string, any>;
  defaultSettings: Record<string, any>;
  isMarkdownEditorEnabled: boolean;
}): ProblemState => {
  if (isBlankProblem({ rawOLX })) {
    return problemReducer(state, problemActions.setEnableTypeSelection(camelizeKeys(defaultSettings)));
  }
  return problemReducer(
    state,
    problemActions.load({
      ...getDataFromOlx({ rawOLX, rawSettings, defaultSettings }),
      rawMarkdown: rawSettings.markdown,
      isMarkdownEditorEnabled,
    } as any),
  );
};

/**
 * What picking a problem type in the type selection does: the state fields to set (from the type's template) and the
 * new block title. `defaultSettings` are camel-cased, as the editor state holds them.
 */
export const getSelectedTypeData = ({
  selected,
  defaultSettings,
  formatMessage,
}: {
  selected: string;
  defaultSettings?: Record<string, any>;
  formatMessage?: FormatMessage;
}): { fields: Partial<ProblemState>; title: string; } => {
  if (Object.values(AdvanceProblemKeys).includes(selected as any)) {
    const title = formatMessage
      ? getAdvanceProblems(formatMessage)[selected].title
      : AdvanceProblems[selected].title;
    return {
      fields: { problemType: ProblemTypeKeys.ADVANCED, rawOLX: AdvanceProblems[selected].template },
      title,
    };
  }
  const newState = getDataFromOlx({
    rawOLX: ProblemTypes[selected].template,
    rawSettings: {
      weight: 1,
      attempts_before_showanswer_button: 0,
      show_reset_button: null,
      showanswer: null,
    },
    defaultSettings: snakeCaseKeys(defaultSettings),
  });
  const title = formatMessage ? getProblemTypes(formatMessage)[selected].title : ProblemTypes[selected].title;
  return {
    fields: { ...newState, rawMarkdown: ProblemTypes[selected].markdownTemplate },
    title,
  };
};

/**
 * The problem editor's state when it opens, built from the block (`useEditorBlock().data`, undefined when creating
 * a block) and the course defaults (`useProblemDefaultSettings().data`, snake-cased; pass `{}` if that request
 * failed).
 *
 * If `selectedProblemType` is given (a new block opened with a type already chosen, other than "advanced"), that
 * type is applied as if picked in the type selection, and its title is returned to set as the block title.
 */
export const buildInitialProblemState = ({
  blockData,
  defaultSettings,
  selectedProblemType,
  formatMessage,
}: {
  blockData: EditorBlock | undefined;
  defaultSettings: Record<string, any>;
  selectedProblemType?: string | null;
  formatMessage?: FormatMessage;
}): { state: ProblemState; title: string | null; } => {
  const rawOLX = get(blockData, 'data', '') as string;
  const rawSettings = get(blockData, 'metadata', {}) as Record<string, any>;
  const isMarkdownEditorEnabled = get(blockData, 'metadata.markdown_edited', false) as boolean;
  let state: ProblemState = { ...initialProblemState, defaultSettings: camelizeKeys(defaultSettings) };
  state = loadProblem(state, {
    rawOLX,
    rawSettings,
    defaultSettings,
    isMarkdownEditorEnabled,
  });
  if (selectedProblemType && selectedProblemType !== ProblemTypeKeys.ADVANCED) {
    // As before, the type picked up front does not get the course defaults.
    const { fields, title } = getSelectedTypeData({
      selected: selectedProblemType,
      defaultSettings: {},
      formatMessage,
    });
    return { state: problemReducer(state, problemActions.updateField(fields)), title };
  }
  return { state, title: null };
};

/**
 * The state fields to set when switching to the advanced (raw OLX) editor. From the markdown editor the OLX is
 * converted from the markdown being edited (or the last saved OLX if the editor is gone); from the visual editor it
 * is built from the current state and the content of the TinyMCE editors.
 */
export const getAdvancedEditorFields = (
  problem: ProblemState,
  editorRef: { current?: any; } | null | undefined,
): Partial<ProblemState> => {
  let rawOLX: string;
  if (problem.isMarkdownEditorEnabled) {
    if (editorRef?.current?.state?.doc) {
      const markdownContent = editorRef.current.state.doc.toString();
      rawOLX = convertMarkdownToXml(markdownContent);
    } else {
      rawOLX = problem.rawOLX;
    }
  } else {
    const editorObject = fetchEditorContent({ format: '' });
    rawOLX = new ReactStateOLXParser({ problem, editorObject }).buildOLX();
  }
  return {
    problemType: ProblemTypeKeys.ADVANCED,
    rawOLX,
    isMarkdownEditorEnabled: false,
  };
};

/** The state fields to set when switching to the markdown editor. */
export const getMarkdownEditorFields = (): Partial<ProblemState> => ({ isMarkdownEditorEnabled: true });
