import React from 'react';
import { EditorView } from '@codemirror/view';
import userEvent from '@testing-library/user-event';
import { initializeMocks, screen } from '@src/testUtils';
import { ProblemTypeKeys } from '@src/editors/data/constants/problem';
import { buildInitialProblemState } from '../../data/loadProblem';
import { renderWithProblemState } from '../../problemEditorTestUtils';
import EditProblemView from './index';

jest.mock('./SettingsWidget', () => () => null);

const mockSave = jest.fn();
jest.mock('../../../EditorContainer', () =>
  function mockEditorContainer({ children, getContent }) {
    return (
      <>
        <button type="button" onClick={() => mockSave(getContent())}>Save</button>
        {children}
      </>
    );
  });

function editor() {
  return EditorView.findFromDOM(screen.getByRole('textbox'))!;
}

function renderMarkdown(rawMarkdown: string) {
  return renderWithProblemState(<EditProblemView />, {
    problemState: { problemType: ProblemTypeKeys.SINGLESELECT, isMarkdownEditorEnabled: true, rawMarkdown },
  });
}

describe('Markdown toolbar', () => {
  // CodeMirror measures the selection on animation frames. jsdom has no layout engine.
  beforeAll(() => {
    Range.prototype.getClientRects = () => document.body.getClientRects();
    Range.prototype.getBoundingClientRect = () => document.body.getBoundingClientRect();
  });

  beforeEach(() => {
    initializeMocks();
    mockSave.mockReset();
  });

  it.each([
    ['Heading', '<h3 '],
    ['Multiple choice', '<multiplechoiceresponse>'],
    ['Checkboxes', '<choiceresponse>'],
    ['Text input', '<stringresponse '],
    ['Numerical input', '<numericalresponse '],
    ['Dropdown', '<optionresponse>'],
    ['Explanation', '<solution>'],
  ])('inserts a %s template at the cursor and saves the expected OLX', async (name, tag) => {
    const user = userEvent.setup();
    renderMarkdown('BeforeAfter');
    const view = editor();
    view.dispatch({ selection: { anchor: 6 } });
    await user.click(screen.getByRole('button', { name }));
    expect(view.hasFocus).toBe(true);
    expect(view.state.doc.toString()).toMatch(/^Before\n[\s\S]+\nAfter$/);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(mockSave).toHaveBeenCalledWith(expect.objectContaining({
      olx: expect.stringContaining(tag),
      settings: expect.objectContaining({ markdown: view.state.doc.toString(), markdown_edited: true }),
    }));
  });

  it.each([
    ['Heading', 'Title', 'Title\n===='],
    ['Multiple choice', 'a\n\nx b\n', '( ) a\n(x) b'],
    ['Checkboxes', 'X a\nxylophone', '[x] a\n[ ] xylophone'],
    ['Text input', 'Blue', 's= Blue'],
    ['Numerical input', '42', '= 42'],
    ['Dropdown', 'a, (b)', '[[a, (b)]]'],
    ['Explanation', 'Because', '[explanation]\nBecause\n[explanation]'],
  ])('formats the selected text with %s', async (name, selection, expected) => {
    const user = userEvent.setup();
    renderMarkdown(`Before\n${selection}\nAfter`);
    const view = editor();
    view.dispatch({ selection: { anchor: 7, head: 7 + selection.length } });
    await user.click(screen.getByRole('button', { name }));
    expect(view.state.doc.toString()).toBe(`Before\n${expected}${selection.endsWith('\n') ? '\n' : ''}\nAfter`);
  });

  it('keeps an answer with leading zeros as text and marks the problem dirty', async () => {
    const user = userEvent.setup();
    const { getProblemState } = renderMarkdown('0012');
    editor().dispatch({ selection: { anchor: 4, head: 0 } });
    await user.click(screen.getByRole('button', { name: 'Text input' }));
    expect(getProblemState().isDirty).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(mockSave.mock.calls[0][0].olx).toContain('<stringresponse answer="0012"');
  });

  it('uses one tab stop and arrow keys, then restores editor focus and reopens the saved problem', async () => {
    const user = userEvent.setup();
    const { unmount } = renderMarkdown('');
    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Heading' })).toHaveFocus();
    await user.keyboard('{ArrowRight}{Enter}');
    expect(editor().hasFocus).toBe(true);
    const markdown = editor().state.doc.toString();
    expect(markdown).toContain('(x)');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    const { olx, settings } = mockSave.mock.calls[0][0];
    unmount();
    const { state } = buildInitialProblemState({
      blockData: { id: 'problem', display_name: 'Problem', data: olx, metadata: settings },
      defaultSettings: {},
    });
    renderWithProblemState(<EditProblemView />, { problemState: state });
    expect(editor().state.doc.toString()).toBe(markdown);
  });

  it('keeps the toolbar out of the advanced editor', () => {
    renderWithProblemState(<EditProblemView />, {
      problemState: { problemType: ProblemTypeKeys.ADVANCED, rawOLX: '<problem />' },
    });
    expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();
  });
});
