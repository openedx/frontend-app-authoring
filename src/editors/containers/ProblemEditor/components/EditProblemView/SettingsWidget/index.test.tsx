import React from 'react';

import { ProblemTypeKeys } from '@src/editors/data/constants/problem';
import { screen, initializeMocks, waitFor } from '@src/testUtils';
import {
  renderWithProblemState,
  WithPendingImage,
  type ProblemStateOverrides,
} from '../../../problemEditorTestUtils';
import * as hooks from './hooks';
import SettingsWidget from '.';

jest.mock('./settingsComponents/GeneralFeedback', () => 'GeneralFeedback');
jest.mock('./settingsComponents/GroupFeedback', () => 'GroupFeedback');
jest.mock('./settingsComponents/Randomization', () => 'Randomization');
jest.mock(
  './settingsComponents/HintsCard',
  () => ({ images }) =>
    jest.requireActual('react').createElement('hintscard', { 'data-images': Object.keys(images).join(',') }),
);
jest.mock('./settingsComponents/ResetCard', () => 'ResetCard');
jest.mock(
  './settingsComponents/ScoringCard',
  () => ({ defaultValue }) => <div data-testid="scoringcard" data-default={defaultValue} />,
);
jest.mock(
  './settingsComponents/ShowAnswerCard',
  () => ({ defaultValue }) => <div data-testid="showanswercard" data-default={defaultValue} />,
);
jest.mock('./settingsComponents/SwitchEditorCard', () => 'SwitchEditorCard');
jest.mock('./settingsComponents/TimerCard', () => 'TimerCard');
jest.mock('./settingsComponents/TypeCard', () => 'TypeCard');
jest.mock('./settingsComponents/Tolerance', () => ({ ToleranceCard: 'ToleranceCard' }));

describe('SettingsWidget', () => {
  const showAdvancedSettingsCardsBaseProps = {
    isAdvancedCardsVisible: false,
    showAdvancedCards: jest.fn().mockName('showAdvancedSettingsCards.showAdvancedCards'),
  };
  const showAdvancedCards = () =>
    jest.spyOn(hooks, 'showAdvancedSettingsCards').mockReturnValue({
      ...showAdvancedSettingsCardsBaseProps,
      isAdvancedCardsVisible: true,
    });

  const problemState: ProblemStateOverrides = {
    problemType: ProblemTypeKeys.TEXTINPUT,
    defaultSettings: {
      maxAttempts: 2,
      showanswer: 'finished',
      showResetButton: false,
    },
  };

  const renderSettingsWidget = (
    problemType: string = ProblemTypeKeys.TEXTINPUT,
    { state = {}, ...options }: { state?: ProblemStateOverrides; learningContextId?: string; blockId?: string; } = {},
  ) =>
    renderWithProblemState(<SettingsWidget problemType={problemType} />, {
      ...options,
      problemState: { ...problemState, ...state },
    });

  const libraryOptions = { learningContextId: 'lib:Org:LIB', blockId: 'lb:Org:LIB:problem:test-block' };

  beforeEach(() => {
    initializeMocks();
  });

  describe('renders', () => {
    test('renders Settings widget page', () => {
      jest.spyOn(hooks, 'showAdvancedSettingsCards').mockReturnValue(showAdvancedSettingsCardsBaseProps);
      const { container } = renderSettingsWidget();
      expect(hooks.showAdvancedSettingsCards).toHaveBeenCalled();
      expect(screen.getByText('Show advanced settings')).toBeInTheDocument();
      expect(screen.queryByTestId('scoringcard')?.getAttribute('data-default')).toEqual('2');
      expect(container.querySelector('tolerancecard')).not.toBeInTheDocument();
    });

    test('renders the tolerance card for numeric input', () => {
      const { container } = renderSettingsWidget(ProblemTypeKeys.NUMERIC);
      expect(container.querySelector('tolerancecard')).toBeInTheDocument();
    });

    test('renders the group feedback card for multi-select', () => {
      const { container } = renderSettingsWidget(ProblemTypeKeys.MULTISELECT);
      expect(container.querySelector('groupfeedback')).toBeInTheDocument();
    });

    test('renders Settings widget page advanced settings visible', () => {
      showAdvancedCards();
      const { container } = renderSettingsWidget();
      expect(screen.queryByText('Show advanced settings')).not.toBeInTheDocument();
      expect(screen.queryByTestId('showanswercard')?.getAttribute('data-default')).toEqual('finished');
      expect(container.querySelector('resetcard')).toBeInTheDocument();
      expect(container.querySelector('timercard')).toBeInTheDocument();
    });

    test('renders Settings widget for Advanced Problem with correct widgets', () => {
      showAdvancedCards();
      const { container } = renderSettingsWidget(ProblemTypeKeys.ADVANCED);
      expect(container.querySelector('randomization')).toBeInTheDocument();
    });
  });

  describe('SwitchEditorCard rendering (markdown vs advanced)', () => {
    test('shows two SwitchEditorCard components when markdown is available and not currently enabled', () => {
      showAdvancedCards();
      const { container } = renderSettingsWidget(ProblemTypeKeys.TEXTINPUT, {
        state: { isMarkdownEditorEnabled: false, rawMarkdown: '## Problem' },
      });
      expect(container.querySelectorAll('switcheditorcard')).toHaveLength(2);
    });

    test('shows only the advanced SwitchEditorCard when already in markdown mode', () => {
      showAdvancedCards();
      const { container } = renderSettingsWidget(ProblemTypeKeys.TEXTINPUT, {
        state: { isMarkdownEditorEnabled: true, rawMarkdown: '## Problem' },
      });
      const cards = container.querySelectorAll('switcheditorcard');
      expect(cards).toHaveLength(1);
      expect(cards[0].getAttribute('editortype')).toBe('advanced');
    });

    test('shows only the advanced SwitchEditorCard when the problem has no markdown', () => {
      showAdvancedCards();
      const { container } = renderSettingsWidget(ProblemTypeKeys.TEXTINPUT, {
        state: { isMarkdownEditorEnabled: false, rawMarkdown: '' },
      });
      const cards = container.querySelectorAll('switcheditorcard');
      expect(cards).toHaveLength(1);
      expect(cards[0].getAttribute('editortype')).toBe('advanced');
    });
  });

  describe('isLibrary', () => {
    test('renders Settings widget page', () => {
      jest.spyOn(hooks, 'showAdvancedSettingsCards').mockReturnValue(showAdvancedSettingsCardsBaseProps);
      const { container } = renderSettingsWidget(ProblemTypeKeys.TEXTINPUT, libraryOptions);
      expect(screen.queryByTestId('scoringcard')).not.toBeInTheDocument();
      expect(container.querySelector('timercard')).not.toBeInTheDocument();
      expect(container.querySelector('resetcard')).not.toBeInTheDocument();
      expect(container.querySelector('typecard')).toBeInTheDocument();
      expect(container.querySelector('hintscard')).toBeInTheDocument();
      expect(screen.getByText('Show advanced settings')).toBeInTheDocument();
    });

    test('renders Settings widget page advanced settings visible', () => {
      showAdvancedCards();
      const { container } = renderSettingsWidget(ProblemTypeKeys.TEXTINPUT, libraryOptions);
      expect(screen.queryByText('Show advanced settings')).not.toBeInTheDocument();
      expect(screen.queryByTestId('showanswercard')).not.toBeInTheDocument();
      expect(container.querySelector('resetcard')).not.toBeInTheDocument();
      expect(container.querySelector('typecard')).toBeInTheDocument();
      expect(container.querySelector('hintscard')).toBeInTheDocument();
    });

    test('renders Settings widget for Advanced Problem with correct widgets', () => {
      showAdvancedCards();
      const { container } = renderSettingsWidget(ProblemTypeKeys.ADVANCED, libraryOptions);
      expect(container.querySelector('randomization')).toBeInTheDocument();
    });

    test('offers the images picked while creating the problem to the hints', async () => {
      const { container } = renderWithProblemState(
        <WithPendingImage name="picked.png">
          <SettingsWidget problemType={ProblemTypeKeys.TEXTINPUT} />
        </WithPendingImage>,
        { ...libraryOptions, blockId: '', problemState },
      );
      await waitFor(() => expect(container.querySelector('hintscard')).toHaveAttribute('data-images', 'picked.png'));
    });
  });
});
