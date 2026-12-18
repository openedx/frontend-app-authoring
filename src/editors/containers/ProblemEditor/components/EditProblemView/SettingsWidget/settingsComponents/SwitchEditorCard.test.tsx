import React from 'react';
import { screen, initializeMocks, within } from '@src/testUtils';
import userEvent from '@testing-library/user-event';
import { ProblemTypeKeys } from '@src/editors/data/constants/problem';
import { renderWithProblemState } from '../../../../problemEditorTestUtils';
import SwitchEditorCard from './SwitchEditorCard';

describe('SwitchEditorCard', () => {
  beforeEach(() => {
    initializeMocks();
    window.scrollTo = jest.fn();
  });

  describe('markdown', () => {
    const renderSwitchEditorCard = (problemType: string = ProblemTypeKeys.TEXTINPUT) =>
      renderWithProblemState(<SwitchEditorCard problemType={problemType} editorType="markdown" />, {
        problemState: { problemType: problemType as any, rawMarkdown: '## Problem' },
      });

    test('asks for confirmation before switching', async () => {
      const user = userEvent.setup();
      renderSwitchEditorCard();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Switch to markdown editor' }));
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    test('switches to the markdown editor when confirmed', async () => {
      const user = userEvent.setup();
      const { getProblemState } = renderSwitchEditorCard();
      await user.click(screen.getByRole('button', { name: 'Switch to markdown editor' }));
      const modal = screen.getByRole('dialog');
      expect(getProblemState().isMarkdownEditorEnabled).toBe(false);
      await user.click(within(modal).getByRole('button', { name: 'Switch to markdown editor' }));
      expect(getProblemState().isMarkdownEditorEnabled).toBe(true);
      expect(window.scrollTo).toHaveBeenCalled();
    });

    test('renders nothing for advanced problemType', () => {
      renderSwitchEditorCard(ProblemTypeKeys.ADVANCED);
      expect(screen.queryByRole('button', { name: 'Switch to markdown editor' })).not.toBeInTheDocument();
    });
  });

  describe('advanced', () => {
    test('switches from the markdown editor to the advanced editor, converting the markdown', async () => {
      const user = userEvent.setup();
      const editorRef = { current: { state: { doc: { toString: () => 'Some markdown' } } } };
      const { getProblemState } = renderWithProblemState(
        <SwitchEditorCard problemType={ProblemTypeKeys.TEXTINPUT} editorType="advanced" />,
        {
          editorRef,
          problemState: { problemType: ProblemTypeKeys.TEXTINPUT, isMarkdownEditorEnabled: true },
        },
      );
      await user.click(screen.getByRole('button', { name: 'Switch to advanced editor' }));
      const modal = screen.getByRole('dialog');
      await user.click(within(modal).getByRole('button', { name: 'Switch to advanced editor' }));
      expect(getProblemState()).toEqual(expect.objectContaining({
        problemType: ProblemTypeKeys.ADVANCED,
        rawOLX: '<problem>\n<p>Some markdown</p>\n</problem>',
        isMarkdownEditorEnabled: false,
      }));
    });
  });
});
