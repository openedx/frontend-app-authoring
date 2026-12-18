import React from 'react';
import { act, renderHook } from '@testing-library/react';

import { ProblemTypeKeys } from '@src/editors/data/constants/problem';
import { makeProblemState, type ProblemStateOverrides } from './problemEditorTestUtils';
import { ProblemStateProvider, useProblemState } from './ProblemStateContext';

const renderProblemState = (overrides: ProblemStateOverrides = {}) =>
  renderHook(() => useProblemState(), {
    wrapper: ({ children }) => (
      <ProblemStateProvider initialState={makeProblemState(overrides)}>{children}</ProblemStateProvider>
    ),
  });

const markdownEditorRef = { current: { state: { doc: { toString: () => 'Some markdown' } } } };

describe('ProblemStateProvider', () => {
  it('starts from the initial state', () => {
    const { result } = renderProblemState({ question: 'What?' });
    expect(result.current.state.question).toEqual('What?');
    expect(result.current.getState()).toBe(result.current.state);
  });

  it('updates the state, and getState() returns the latest one to callbacks made earlier', () => {
    const { result } = renderProblemState({ problemType: ProblemTypeKeys.SINGLESELECT });
    const { getState } = result.current;
    act(() => result.current.addAnswer());
    act(() => result.current.updateAnswer({ id: 'A', correct: true }));
    act(() => result.current.updateSettings({ timeBetween: 3 }));
    act(() => result.current.updateQuestion('Why?'));
    expect(getState().answers).toEqual([expect.objectContaining({ id: 'A', correct: true })]);
    expect(getState().correctAnswerCount).toEqual(1);
    expect(getState().settings.timeBetween).toEqual(3);
    expect(getState().question).toEqual('Why?');
    expect(getState().isDirty).toBe(true);

    act(() => result.current.setDirty(false));
    act(() => result.current.addAnswerRange());
    act(() => result.current.updateField({ generalFeedback: 'Nice' }));
    expect(getState().answers).toEqual([expect.objectContaining({ isAnswerRange: true })]);
    expect(getState().generalFeedback).toEqual('Nice');
    (window as any).tinymce.get = jest.fn(() => null);
    act(() => result.current.deleteAnswer({ id: 'A', correct: false, editorState: {} }));
    expect(getState().answers).toEqual([expect.objectContaining({ id: 'A', isAnswerRange: false })]);
  });

  it('switchEditor("markdown") turns the markdown editor on', () => {
    const { result } = renderProblemState({ problemType: ProblemTypeKeys.SINGLESELECT });
    act(() => result.current.switchEditor('markdown', null));
    expect(result.current.state.isMarkdownEditorEnabled).toBe(true);
  });

  it('switchEditor("advanced") converts the current markdown to OLX', () => {
    const { result } = renderProblemState({ problemType: ProblemTypeKeys.SINGLESELECT });
    act(() => result.current.switchToMarkdownEditor());
    // The switch reads the state at call time, so it sees the markdown editor turned on just above.
    act(() => result.current.switchEditor('advanced', markdownEditorRef));
    expect(result.current.state).toEqual(expect.objectContaining({
      problemType: ProblemTypeKeys.ADVANCED,
      rawOLX: '<problem>\n<p>Some markdown</p>\n</problem>',
      isMarkdownEditorEnabled: false,
    }));
  });
});
