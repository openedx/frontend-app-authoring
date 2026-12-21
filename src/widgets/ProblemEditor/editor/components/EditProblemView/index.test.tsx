import React from 'react';
import type MockAdapter from 'axios-mock-adapter';
import userEvent from '@testing-library/user-event';
import { screen, initializeMocks, waitFor } from '@src/testUtils';
import { ProblemTypeKeys } from '@src/editors/data/constants/problem';
import * as urls from '@src/editors/data/services/cms/urls';
import { renderWithProblemState } from '../../problemEditorTestUtils';
import EditProblemView from './index';

jest.mock('./AnswerWidget', () =>
  function mockAnswerWidget() {
    return <div>AnswerWidget</div>;
  });
jest.mock('./SettingsWidget', () =>
  function mockSettingsWidget() {
    return <div>SettingsWidget</div>;
  });
jest.mock('./QuestionWidget', () =>
  function mmockQuestionWidget() {
    return <div>QuestionWidget</div>;
  });
jest.mock('./ExplanationWidget', () =>
  function mockExplanationWidget() {
    return <div>ExplanationWidget</div>;
  });
jest.mock('@src/editors/sharedComponents/RawEditor', () =>
  function mockRawEditor({ lang, content }) {
    return <div>{lang}:{content}</div>;
  });

// The shell: its Save button calls `getContent()` the way the real one does, and shows what it got.
let mockSavedContent: any;
let mockContainerProps: any;
jest.mock('@src/editors/containers/EditorContainer', () =>
  function mockEditorContainer(props) {
    mockContainerProps = props;
    const { children, getContent, isDirty } = props;
    return (
      <section>
        <button
          type="button"
          onClick={() => {
            mockSavedContent = getContent();
          }}
        >
          Shell save
        </button>
        <span>dirty={String(isDirty())}</span>
        {children}
      </section>
    );
  });

const blockId = 'block-v1:Org+COURSE+RUN+type@problem+block@test-block';
const editorOptions = { blockId };

const visualProblem = {
  problemType: ProblemTypeKeys.NUMERIC,
  rawOLX: '<problem></problem>',
  rawMarkdown: '## Problem',
  isMarkdownEditorEnabled: false,
};

describe('EditProblemView', () => {
  let axiosMock: MockAdapter;
  const onCancel = jest.fn();
  const onSaved = jest.fn();

  beforeEach(() => {
    axiosMock = initializeMocks().axiosMock;
    onCancel.mockClear();
    onSaved.mockClear();
    mockSavedContent = undefined;
    // The question's TinyMCE editor, which the content is read from on save
    (window as any).tinymce.get = jest.fn(() => [
      { id: 'question', getContent: () => '<p>Question?</p>', isDirty: () => false },
    ]);
  });

  it('renders standard problem widgets', () => {
    renderWithProblemState(<EditProblemView onCancel={onCancel} onSave={onSaved} />, {
      ...editorOptions,
      problemState: visualProblem,
    });
    expect(screen.getByText('QuestionWidget')).toBeInTheDocument();
    expect(screen.getByText('ExplanationWidget')).toBeInTheDocument();
    expect(screen.getByText('AnswerWidget')).toBeInTheDocument();
    expect(screen.getByText('SettingsWidget')).toBeInTheDocument();
    expect(screen.queryByText(/xml:/)).not.toBeInTheDocument();
    expect(screen.queryByText(/markdown:/)).not.toBeInTheDocument();
    expect(screen.getByText('dirty=false')).toBeInTheDocument();
  });

  // The shell calls these on Cancel and Discard, and after its built-in save has saved the block.
  it('hands the shell both callbacks', () => {
    renderWithProblemState(<EditProblemView onCancel={onCancel} onSave={onSaved} />, {
      ...editorOptions,
      problemState: visualProblem,
    });
    expect(mockContainerProps.onCancel).toBe(onCancel);
    expect(mockContainerProps.onSave).toBe(onSaved);
  });

  it('reports the problem as dirty once it changes', () => {
    renderWithProblemState(<EditProblemView onCancel={onCancel} onSave={onSaved} />, {
      ...editorOptions,
      problemState: { ...visualProblem, isDirty: true },
    });
    expect(screen.getByText('dirty=true')).toBeInTheDocument();
  });

  it('renders advanced problem with RawEditor', () => {
    renderWithProblemState(<EditProblemView onCancel={onCancel} onSave={onSaved} />, {
      ...editorOptions,
      problemState: { ...visualProblem, problemType: ProblemTypeKeys.ADVANCED },
    });
    expect(screen.getByText('xml:<problem></problem>')).toBeInTheDocument();
    expect(screen.getByText('SettingsWidget')).toBeInTheDocument();
  });

  it('renders markdown editor with RawEditor', () => {
    renderWithProblemState(<EditProblemView onCancel={onCancel} onSave={onSaved} />, {
      ...editorOptions,
      problemState: { ...visualProblem, isMarkdownEditorEnabled: true },
    });
    expect(screen.getByText('markdown:## Problem')).toBeInTheDocument();
  });

  it('gives the shell the content built from the latest state', async () => {
    const user = userEvent.setup();
    const { problemContext } = renderWithProblemState(<EditProblemView onCancel={onCancel} onSave={onSaved} />, {
      ...editorOptions,
      problemState: {
        ...visualProblem,
        answers: [{ id: 'A', title: '', correct: true }],
        correctAnswerCount: 1,
      },
    });
    // Changed after the shell got its `getContent`
    React.act(() => problemContext().updateAnswer({ id: 'A', title: '42' }));
    await user.click(screen.getByRole('button', { name: 'Shell save' }));
    expect(mockSavedContent.olx).toContain('42');
    expect(mockSavedContent.settings).toEqual(expect.objectContaining({ markdown: null, markdown_edited: false }));
    expect(screen.queryByText('No correct answer has been specified.')).not.toBeInTheDocument();
  });

  describe('when the problem has no correct answer', () => {
    const problemState = { ...visualProblem, answers: [{ id: 'A', title: '', correct: true }] };

    it('shows the warning instead of saving, and cancel closes it', async () => {
      const user = userEvent.setup();
      renderWithProblemState(<EditProblemView onCancel={onCancel} onSave={onSaved} />, {
        ...editorOptions,
        problemState,
      });
      await user.click(screen.getByRole('button', { name: 'Shell save' }));
      expect(mockSavedContent).toBeNull();
      expect(screen.getByText('No correct answer has been specified.')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Cancel' }));
      await waitFor(() => expect(screen.queryByText('No correct answer has been specified.')).not.toBeInTheDocument());
    });

    it('saves anyway with "Ok", then returns', async () => {
      const user = userEvent.setup();
      axiosMock.onPost(urls.block({ blockId })).reply(200, { id: blockId });
      renderWithProblemState(<EditProblemView onCancel={onCancel} onSave={onSaved} />, {
        ...editorOptions,
        problemState,
      });
      await user.click(screen.getByRole('button', { name: 'Shell save' }));
      await user.click(screen.getByRole('button', { name: 'Ok' }));
      await waitFor(() => expect(onSaved).toHaveBeenCalledWith({ id: blockId }));
      expect(JSON.parse(axiosMock.history.post[0].data)).toEqual(expect.objectContaining({
        data: expect.stringContaining('<problem>'),
      }));
    });

    it('shows an error if saving anyway fails', async () => {
      const user = userEvent.setup();
      axiosMock.onPost(urls.block({ blockId })).reply(500);
      renderWithProblemState(<EditProblemView onCancel={onCancel} onSave={onSaved} />, {
        ...editorOptions,
        problemState,
      });
      await user.click(screen.getByRole('button', { name: 'Shell save' }));
      await user.click(screen.getByRole('button', { name: 'Ok' }));
      expect(await screen.findByText(/Content save failed/)).toBeInTheDocument();
      expect(onSaved).not.toHaveBeenCalled();
    });
  });
});
