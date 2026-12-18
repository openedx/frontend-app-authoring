import {
  AdvanceProblems,
  ProblemTypeKeys,
  ProblemTypes,
} from '@src/editors/data/constants/problem';
import {
  buildInitialProblemState,
  getAdvancedEditorFields,
  getDataFromOlx,
  getMarkdownEditorFields,
  getSelectedTypeData,
  isBlankProblem,
  loadProblem,
} from './loadProblem';
import { OLXParser } from './OLXParser';
import { initialProblemState } from './problemReducer';
import {
  advancedProblemOlX,
  blankProblemOLX,
  checkboxesOLXWithFeedbackAndHintsOLX,
} from './mockData/olxTestData';

const mockBuildOlx = jest.fn(() => 'BuiltOLX');
jest.mock('./ReactStateOLXParser', () => jest.fn().mockImplementation(() => ({ buildOLX: mockBuildOlx })));

const blockData = (data: string, metadata: Record<string, any> = {}) => ({
  id: 'block-v1:Org+COURSE+RUN+type@problem+block@test-block',
  display_name: 'A problem',
  data,
  metadata,
});

describe('loadProblem functions', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('isBlankProblem', () => {
    it('is true for an empty problem tag', () => {
      expect(isBlankProblem({ rawOLX: '<problem></problem>' })).toBe(true);
      expect(isBlankProblem({ rawOLX: ' <problem /> ' })).toBe(true);
    });
    it('is false for a problem with content', () => {
      expect(isBlankProblem({ rawOLX: advancedProblemOlX.rawOLX })).toBe(false);
    });
  });

  describe('getDataFromOlx', () => {
    it('parses a visual problem', () => {
      const data = getDataFromOlx({
        rawOLX: checkboxesOLXWithFeedbackAndHintsOLX.rawOLX,
        rawSettings: { weight: 2 },
        defaultSettings: {},
      });
      expect(data.problemType).toEqual(ProblemTypeKeys.MULTISELECT);
      expect(data.rawOLX).toEqual(checkboxesOLXWithFeedbackAndHintsOLX.rawOLX);
      expect(data.answers.length).toBeGreaterThan(0);
      expect(data.settings.scoring.weight).toEqual(2);
    });
    it('returns an advanced problem when the visual editor cannot show it', () => {
      const data = getDataFromOlx({ rawOLX: advancedProblemOlX.rawOLX, rawSettings: {}, defaultSettings: {} });
      expect(data.problemType).toEqual(ProblemTypeKeys.ADVANCED);
      expect(data.rawOLX).toEqual(advancedProblemOlX.rawOLX);
    });
    it('falls back to an advanced problem when the OLX cannot be parsed', () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      jest.spyOn(OLXParser.prototype, 'getParsedOLXData').mockImplementation(() => {
        throw new Error('bad OLX');
      });
      const data = getDataFromOlx({ rawOLX: '<problem>bad</problem>', rawSettings: {}, defaultSettings: {} });
      expect(data).toEqual(expect.objectContaining({
        problemType: ProblemTypeKeys.ADVANCED,
        rawOLX: '<problem>bad</problem>',
      }));
    });
    it('returns only the settings when there is no OLX', () => {
      const data = getDataFromOlx({ rawOLX: '', rawSettings: {}, defaultSettings: {} });
      expect(Object.keys(data)).toEqual(['settings']);
    });
  });

  describe('loadProblem', () => {
    it('leaves the type unset for a blank problem and applies the course defaults', () => {
      const state = loadProblem(initialProblemState, {
        rawOLX: blankProblemOLX.rawOLX,
        rawSettings: {},
        defaultSettings: { max_attempts: 3, showanswer: 'always', show_reset_button: true },
        isMarkdownEditorEnabled: false,
      });
      expect(state.problemType).toBeNull();
      expect(state.settings.scoring.attempts).toEqual({ number: 3, unlimited: false });
      expect(state.settings.showAnswer.on).toEqual('always');
      expect(state.settings.showResetButton).toEqual(true);
    });
    it('loads an advanced problem as raw OLX', () => {
      const state = loadProblem(initialProblemState, {
        rawOLX: advancedProblemOlX.rawOLX,
        rawSettings: { markdown: null },
        defaultSettings: {},
        isMarkdownEditorEnabled: false,
      });
      expect(state.problemType).toEqual(ProblemTypeKeys.ADVANCED);
      expect(state.rawOLX).toEqual(advancedProblemOlX.rawOLX);
    });
    it('loads the markdown and the markdown editor flag', () => {
      const state = loadProblem(initialProblemState, {
        rawOLX: checkboxesOLXWithFeedbackAndHintsOLX.rawOLX,
        rawSettings: { markdown: 'Some markdown' },
        defaultSettings: {},
        isMarkdownEditorEnabled: true,
      });
      expect(state.problemType).toEqual(ProblemTypeKeys.MULTISELECT);
      expect(state.rawMarkdown).toEqual('Some markdown');
      expect(state.isMarkdownEditorEnabled).toBe(true);
    });
  });

  describe('getSelectedTypeData', () => {
    it('uses the template of an advanced problem type', () => {
      expect(getSelectedTypeData({ selected: 'circuitschematic' })).toEqual({
        fields: { problemType: ProblemTypeKeys.ADVANCED, rawOLX: AdvanceProblems.circuitschematic.template },
        title: AdvanceProblems.circuitschematic.title,
      });
    });
    it('parses the template of a visual problem type, with the course defaults', () => {
      const { fields, title } = getSelectedTypeData({
        selected: ProblemTypeKeys.SINGLESELECT,
        defaultSettings: { maxAttempts: 4 },
      });
      expect(title).toEqual(ProblemTypes[ProblemTypeKeys.SINGLESELECT].title);
      expect(fields.problemType).toEqual(ProblemTypeKeys.SINGLESELECT);
      expect(fields.rawMarkdown).toEqual(ProblemTypes[ProblemTypeKeys.SINGLESELECT].markdownTemplate);
      // A course default for max attempts leaves the problem's own value unset, so the default applies
      expect(fields.settings?.scoring.attempts).toEqual({ number: null, unlimited: false });
    });
    it('localizes the title when given formatMessage', () => {
      const formatMessage = (descriptor: any) => `localized ${descriptor.defaultMessage}`;
      expect(getSelectedTypeData({ selected: 'circuitschematic', formatMessage }).title)
        .toMatch(/^localized /);
      expect(getSelectedTypeData({ selected: ProblemTypeKeys.NUMERIC, defaultSettings: {}, formatMessage }).title)
        .toMatch(/^localized /);
    });
  });

  describe('buildInitialProblemState', () => {
    it('shows the type selection for a blank problem, with the camel-cased course defaults', () => {
      const { state, title } = buildInitialProblemState({
        blockData: blockData(blankProblemOLX.rawOLX),
        defaultSettings: { max_attempts: 2, showanswer: 'finished' },
      });
      expect(title).toBeNull();
      expect(state.problemType).toBeNull();
      expect(state.defaultSettings).toEqual({ maxAttempts: 2, showanswer: 'finished' });
      expect(state.settings.scoring.attempts).toEqual({ number: 2, unlimited: false });
    });
    it('loads an existing problem', () => {
      const { state } = buildInitialProblemState({
        blockData: blockData(checkboxesOLXWithFeedbackAndHintsOLX.rawOLX, {
          markdown: 'md',
          markdown_edited: true,
        }),
        defaultSettings: {},
      });
      expect(state.problemType).toEqual(ProblemTypeKeys.MULTISELECT);
      expect(state.isMarkdownEditorEnabled).toBe(true);
      expect(state.rawMarkdown).toEqual('md');
      expect(state.isDirty).toBe(false);
    });
    it('loads an advanced problem', () => {
      const { state } = buildInitialProblemState({
        blockData: blockData(advancedProblemOlX.rawOLX),
        defaultSettings: {},
      });
      expect(state.problemType).toEqual(ProblemTypeKeys.ADVANCED);
      expect(state.isMarkdownEditorEnabled).toBe(false);
    });
    it('copes with no block data (a new block)', () => {
      const { state } = buildInitialProblemState({ blockData: undefined, defaultSettings: {} });
      expect(state.problemType).toBeNull();
    });
    it('applies a problem type chosen up front and returns its title', () => {
      const { state, title } = buildInitialProblemState({
        blockData: blockData(blankProblemOLX.rawOLX),
        defaultSettings: { max_attempts: 2 },
        selectedProblemType: ProblemTypeKeys.NUMERIC,
      });
      expect(state.problemType).toEqual(ProblemTypeKeys.NUMERIC);
      expect(title).toEqual(ProblemTypes[ProblemTypeKeys.NUMERIC].title);
    });
    it('does not apply "advanced" chosen up front: the type selection opens on the advanced types instead', () => {
      const { state, title } = buildInitialProblemState({
        blockData: blockData(blankProblemOLX.rawOLX),
        defaultSettings: {},
        selectedProblemType: ProblemTypeKeys.ADVANCED,
      });
      expect(state.problemType).toBeNull();
      expect(title).toBeNull();
    });
  });

  describe('getAdvancedEditorFields', () => {
    const editorRef = (content: string) => ({ current: { state: { doc: { toString: () => content } } } });

    it('converts the markdown being edited to OLX', () => {
      const problem = { ...initialProblemState, isMarkdownEditorEnabled: true, rawOLX: 'PREVIOUS_OLX' };
      expect(getAdvancedEditorFields(problem, editorRef('MockMarkdownContent'))).toEqual({
        problemType: ProblemTypeKeys.ADVANCED,
        rawOLX: '<problem>\n<p>MockMarkdownContent</p>\n</problem>',
        isMarkdownEditorEnabled: false,
      });
    });
    it('falls back to the previous OLX if the markdown editor is gone', () => {
      const problem = { ...initialProblemState, isMarkdownEditorEnabled: true, rawOLX: 'PREVIOUS_OLX' };
      expect(getAdvancedEditorFields(problem, null)).toEqual({
        problemType: ProblemTypeKeys.ADVANCED,
        rawOLX: 'PREVIOUS_OLX',
        isMarkdownEditorEnabled: false,
      });
    });
    it('builds the OLX from the visual editor state', () => {
      (window as any).tinymce.get = jest.fn(() => []);
      expect(getAdvancedEditorFields(initialProblemState, editorRef('ignored'))).toEqual({
        problemType: ProblemTypeKeys.ADVANCED,
        rawOLX: 'BuiltOLX',
        isMarkdownEditorEnabled: false,
      });
    });
  });

  it('getMarkdownEditorFields turns the markdown editor on', () => {
    expect(getMarkdownEditorFields()).toEqual({ isMarkdownEditorEnabled: true });
  });
});
