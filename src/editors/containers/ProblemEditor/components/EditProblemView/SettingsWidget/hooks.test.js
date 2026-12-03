import { act, renderHook } from '@testing-library/react';
import * as problemConstants from '@src/editors/data/constants/problem';
import { ProblemTypeKeys, ProblemTypes } from '@src/editors/data/constants/problem';
import messages from './messages';
import * as hooks from './hooks';
import * as editHooks from '../hooks';

describe('Problem settings hooks', () => {
  let output;
  let updateSettings;
  beforeEach(() => {
    updateSettings = jest.fn();
  });
  describe('Show advanced settings', () => {
    test('advanced cards are hidden until shown', () => {
      const { result } = renderHook(() => hooks.showAdvancedSettingsCards());
      expect(result.current.isAdvancedCardsVisible).toBe(false);
      act(() => {
        result.current.showAdvancedCards();
      });
      expect(result.current.isAdvancedCardsVisible).toBe(true);
    });
  });
  describe('Show full card', () => {
    test('a card starts closed and toggles open and closed', () => {
      const { result } = renderHook(() => hooks.showFullCard(false));
      expect(result.current.isCardCollapsibleOpen).toBe(false);
      act(() => {
        result.current.toggleCardCollapse();
      });
      expect(result.current.isCardCollapsibleOpen).toBe(true);
      act(() => {
        result.current.toggleCardCollapse();
      });
      expect(result.current.isCardCollapsibleOpen).toBe(false);
    });
    test('a card with an expandable text area starts open and stays open', () => {
      const { result } = renderHook(() => hooks.showFullCard(true));
      expect(result.current.isCardCollapsibleOpen).toBe(true);
      act(() => {
        result.current.toggleCardCollapse();
      });
      expect(result.current.isCardCollapsibleOpen).toBe(true);
    });
  });

  describe('Hint card hooks', () => {
    // Hoisted, so each render gets the same list and the summary effect does not loop.
    const noHints = [];
    test('summarizes no hints', () => {
      const { result } = renderHook(() => hooks.hintsCardHooks(noHints, updateSettings));
      expect(result.current.summary).toEqual({ message: messages.noHintSummary, values: {} });
    });
    test('summarizes the first hint and counts the rest, following changes', () => {
      const hints = [{ id: 1, value: 'hint1' }, { id: 2, value: 'hint2' }];
      const { result, rerender } = renderHook(
        ({ value }) => hooks.hintsCardHooks(value, updateSettings),
        { initialProps: { value: hints } },
      );
      expect(result.current.summary).toEqual({ message: messages.hintSummary, values: { hint: 'hint1', count: 1 } });
      rerender({ value: noHints });
      expect(result.current.summary).toEqual({ message: messages.noHintSummary, values: {} });
    });
    test('handleAdd triggers updateSettings', () => {
      const hint1 = { id: 1, value: 'hint1' };
      const hint2 = { id: 2, value: '' };
      const hints = [hint1];
      const { result } = renderHook(() => hooks.hintsCardHooks(hints, updateSettings));
      result.current.handleAdd();
      expect(updateSettings).toHaveBeenCalledWith({ hints: [hint1, hint2] });
    });
    test('handleAdd starts at id 0 when there are no hints', () => {
      const { result } = renderHook(() => hooks.hintsCardHooks(noHints, updateSettings));
      result.current.handleAdd();
      expect(updateSettings).toHaveBeenCalledWith({ hints: [{ id: 0, value: '' }] });
    });
  });
  describe('Hint rows hooks', () => {
    const hint1 = { id: 1, value: 'hint1' };
    const hint2 = { id: 2, value: '' };
    const value = 'modifiedHint';
    const modifiedHint = { id: 2, value };
    const hints = [hint1, hint2];
    beforeEach(() => {
      output = hooks.hintsRowHooks(2, hints, updateSettings);
    });
    test('handleChange', () => {
      output.handleChange(value);
      expect(updateSettings).toHaveBeenCalledWith({ hints: [hint1, modifiedHint] });
    });
    test('handleDelete', () => {
      output.handleDelete();
      expect(updateSettings).toHaveBeenCalledWith({ hints: [hint1] });
    });
  });

  describe('Reset card hooks', () => {
    beforeEach(() => {
      output = hooks.resetCardHooks(updateSettings);
    });
    test('setResetTrue', () => {
      output.setResetTrue();
      expect(updateSettings).toHaveBeenCalledWith({ showResetButton: true });
    });
    test('setResetFalse', () => {
      output.setResetFalse();
      expect(updateSettings).toHaveBeenCalledWith({ showResetButton: false });
    });
  });

  describe('Scoring card hooks', () => {
    const scoring = {
      weight: 1.5,
      attempts: {
        unlimited: false,
        number: 5,
      },
      gradingMethod: 'last_score',
    };
    const defaultValue = 1;
    let result;
    const render = (value = scoring, defaultAttempts = defaultValue) => {
      ({ result } = renderHook(() => hooks.scoringCardHooks(value, updateSettings, defaultAttempts)));
    };
    const displayValue = () => result.current.attemptDisplayValue;

    test('scoringCardHooks initializes display value when attempts.number is null', () => {
      render({ ...scoring, attempts: { unlimited: false, number: null } });
      expect(displayValue()).toEqual(`${defaultValue} (Default)`);
    });
    test('scoringCardHooks initializes display value when attempts.number is blank', () => {
      render({ ...scoring, attempts: { unlimited: false, number: '' } });
      expect(displayValue()).toEqual(`${defaultValue} (Default)`);
    });
    test('scoringCardHooks initializes display value when attempts.number is not null', () => {
      render({ ...scoring, attempts: { unlimited: false, number: 2 } });
      expect(displayValue()).toEqual(2);
    });
    test('scoringCardHooks initializes display value when attempts.number and defaultValue is null', () => {
      render({ ...scoring, attempts: { unlimited: false, number: null } }, null);
      expect(displayValue()).toEqual('');
    });

    describe('handlers', () => {
      beforeEach(() => {
        render();
      });
      test('handleUnlimitedChange sets attempts.unlimited to true when checked', () => {
        act(() => {
          result.current.handleUnlimitedChange({ target: { checked: true } });
        });
        expect(displayValue()).toEqual('');
        expect(updateSettings)
          .toHaveBeenCalledWith({ scoring: { ...scoring, attempts: { number: null, unlimited: true } } });
      });
      test('handleUnlimitedChange sets attempts.unlimited to false when unchecked', () => {
        act(() => {
          result.current.handleUnlimitedChange({ target: { checked: false } });
        });
        expect(displayValue()).toEqual(5);
        expect(updateSettings)
          .toHaveBeenCalledWith({ scoring: { ...scoring, attempts: { number: null, unlimited: false } } });
      });
      test('handleMaxAttemptChange', () => {
        const value = 6;
        act(() => {
          result.current.handleMaxAttemptChange({ target: { value } });
        });
        expect(updateSettings)
          .toHaveBeenCalledWith({ scoring: { ...scoring, attempts: { number: value, unlimited: false } } });
      });
      test('handleMaxAttemptChange set attempts to zero', () => {
        const value = 0;
        act(() => {
          result.current.handleMaxAttemptChange({ target: { value } });
        });
        expect(updateSettings)
          .toHaveBeenCalledWith({ scoring: { ...scoring, attempts: { number: value, unlimited: false } } });
      });
      test('handleMaxAttemptChange set attempts to null value when default max_attempts is present', () => {
        const value = null;
        act(() => {
          result.current.handleMaxAttemptChange({ target: { value } });
        });
        expect(updateSettings)
          .toHaveBeenCalledWith({ scoring: { ...scoring, attempts: { number: null, unlimited: false } } });
      });
      test('handleMaxAttemptChange set attempts to null when default value is inputted', () => {
        const value = '1 (Default)';
        act(() => {
          result.current.handleMaxAttemptChange({ target: { value } });
        });
        expect(updateSettings)
          .toHaveBeenCalledWith({ scoring: { ...scoring, attempts: { number: null, unlimited: false } } });
      });
      test('handleMaxAttemptChange set attempts to non-numeric value', () => {
        const value = 'abc';
        act(() => {
          result.current.handleMaxAttemptChange({ target: { value } });
        });
        expect(updateSettings)
          .toHaveBeenCalledWith({ scoring: { ...scoring, attempts: { number: null, unlimited: false } } });
      });
      test('handleMaxAttemptChange set attempts to empty value', () => {
        const value = '';
        act(() => {
          result.current.handleMaxAttemptChange({ target: { value } });
        });
        expect(displayValue()).toEqual(`${defaultValue} (Default)`);
        expect(updateSettings)
          .toHaveBeenCalledWith({ scoring: { ...scoring, attempts: { number: null, unlimited: false } } });
      });
      test('handleMaxAttemptChange set attempts to negative value', () => {
        const value = -1;
        act(() => {
          result.current.handleMaxAttemptChange({ target: { value } });
        });
        expect(updateSettings)
          .toHaveBeenCalledWith({ scoring: { ...scoring, attempts: { number: 0, unlimited: false } } });
      });
      test('handleMaxAttemptChange set attempts to empty value with no default', () => {
        render(scoring, null);
        act(() => {
          result.current.handleMaxAttemptChange({ target: { value: '' } });
        });
        expect(displayValue()).toEqual('');
        expect(updateSettings)
          .toHaveBeenCalledWith({ scoring: { ...scoring, attempts: { number: null, unlimited: true } } });
      });
      test.each([
        ['a number', 6, 6],
        ['zero', 0, 0],
        ['an empty string', '', ''],
        ['the default value', 1, '1 (Default)'],
        ['a non-numeric value', 'abc', ''],
        ['a negative value', -1, 0],
      ])('handleOnChange shows %s as typed, normalized', (_, value, expected) => {
        act(() => {
          result.current.handleOnChange({ target: { value } });
        });
        expect(displayValue()).toEqual(expected);
        expect(updateSettings).not.toHaveBeenCalled();
      });
      test('handleWeightChange', () => {
        const value = 2;
        result.current.handleWeightChange({ target: { value } });
        expect(updateSettings).toHaveBeenCalledWith({ scoring: { ...scoring, weight: parseFloat(value) } });
      });
      test('handleWeightChange sets a negative or non-numeric weight to zero', () => {
        result.current.handleWeightChange({ target: { value: 'abc' } });
        expect(updateSettings).toHaveBeenCalledWith({ scoring: { ...scoring, weight: 0 } });
      });
      test('handleGradingMethodChange', () => {
        const value = 'first_score';
        result.current.handleGradingMethodChange({ target: { value } });
        expect(updateSettings).toHaveBeenCalledWith({ scoring: { ...scoring, gradingMethod: value } });
      });
    });
  });

  describe('Show answer card hooks', () => {
    const showAnswer = {
      on: 'after_attempts',
      afterAttempts: 5,
    };
    test('shows the attempts field when the answer is shown after some attempts', () => {
      const { result } = renderHook(() => hooks.useAnswerSettings(showAnswer, updateSettings));
      expect(result.current.showAttempts).toBe(true);
    });
    test('hides the attempts field for other choices', () => {
      const { result } = renderHook(() => hooks.useAnswerSettings({ ...showAnswer, on: 'always' }, updateSettings));
      expect(result.current.showAttempts).toBe(false);
    });
    test('handleShowAnswerChange', () => {
      const { result } = renderHook(() => hooks.useAnswerSettings(showAnswer, updateSettings));
      const value = 'always';
      act(() => {
        result.current.handleShowAnswerChange({ target: { value } });
      });
      expect(updateSettings).toHaveBeenCalledWith({ showAnswer: { ...showAnswer, on: value } });
    });
    test('handleAttemptsChange', () => {
      const { result } = renderHook(() => hooks.useAnswerSettings(showAnswer, updateSettings));
      const value = 3;
      result.current.handleAttemptsChange({ target: { value } });
      expect(updateSettings).toHaveBeenCalledWith({
        showAnswer: { ...showAnswer, afterAttempts: parseInt(value, 10) },
      });
    });
  });

  describe('Timer card hooks', () => {
    test('handleChange', () => {
      output = hooks.timerCardHooks(updateSettings);
      const value = 5;
      output.handleChange({ target: { value } });
      expect(updateSettings).toHaveBeenCalledWith({ timeBetween: value });
    });
  });

  describe('Type row hooks', () => {
    const typeRowProps = {
      problemType: ProblemTypeKeys.MULTISELECT,
      typeKey: ProblemTypeKeys.DROPDOWN,
      blockTitle: ProblemTypes[ProblemTypeKeys.MULTISELECT].title,
      setBlockTitle: jest.fn(),
      updateField: jest.fn(),
      updateAnswer: jest.fn(),
      correctAnswerCount: 2,
      answers: [
        { correct: true, id: 'a', title: '<p>testA</p>' },
        { correct: true, id: 'b', title: '<p>testB</p>' },
        { correct: false, id: 'c', title: '<p>testC</p>' },
      ],
    };
    const fetchEditorContent = () => ({
      answers: {
        a: 'testA',
        b: 'testB',
        c: 'testC',
      },
    });
    beforeEach(() => {
      jest.clearAllMocks();
      jest.spyOn(editHooks, 'fetchEditorContent')
        .mockImplementationOnce(fetchEditorContent);
    });
    test('onClick Multi-select to Dropdown', () => {
      output = hooks.typeRowHooks(typeRowProps);
      output.onClick();
      expect(typeRowProps.setBlockTitle).toHaveBeenCalledWith(ProblemTypes[ProblemTypeKeys.DROPDOWN].title);
      expect(typeRowProps.updateAnswer).toHaveBeenNthCalledWith(1, {
        ...typeRowProps.answers[0],
        correct: false,
        title: 'testA',
      });
      expect(typeRowProps.updateAnswer).toHaveBeenNthCalledWith(2, {
        ...typeRowProps.answers[1],
        correct: false,
        title: 'testB',
      });
      expect(typeRowProps.updateAnswer).toHaveBeenNthCalledWith(3, {
        ...typeRowProps.answers[2],
        correct: false,
        title: 'testC',
      });
      expect(typeRowProps.updateField).toHaveBeenCalledWith({ problemType: ProblemTypeKeys.DROPDOWN });
    });

    test('onClick Multi-select to Dropdown with one correct answer', () => {
      const oneAnswerTypeRowProps = {
        ...typeRowProps,
        correctAnswerCount: 1,
        answers: [
          { correct: true, id: 'a', title: '<p>testA</p>' },
          { correct: false, id: 'b', title: '<p>testB</p>' },
          { correct: false, id: 'c', title: '<p>testC</p>' },
        ],
      };
      output = hooks.typeRowHooks(oneAnswerTypeRowProps);
      output.onClick();
      expect(typeRowProps.setBlockTitle).toHaveBeenCalledWith(ProblemTypes[ProblemTypeKeys.DROPDOWN].title);
      expect(typeRowProps.updateAnswer).toHaveBeenNthCalledWith(1, {
        ...oneAnswerTypeRowProps.answers[0],
        title: 'testA',
      });
      expect(typeRowProps.updateAnswer).toHaveBeenNthCalledWith(2, {
        ...oneAnswerTypeRowProps.answers[1],
        title: 'testB',
      });
      expect(typeRowProps.updateAnswer).toHaveBeenNthCalledWith(3, {
        ...oneAnswerTypeRowProps.answers[2],
        title: 'testC',
      });
      expect(typeRowProps.updateField).toHaveBeenCalledWith({ problemType: ProblemTypeKeys.DROPDOWN });
    });
    test('onClick Multi-select to Numeric', () => {
      output = hooks.typeRowHooks({
        ...typeRowProps,
        typeKey: ProblemTypeKeys.NUMERIC,
      });
      output.onClick();
      expect(typeRowProps.setBlockTitle).toHaveBeenCalledWith(ProblemTypes[ProblemTypeKeys.NUMERIC].title);
      expect(typeRowProps.updateAnswer).toHaveBeenNthCalledWith(1, {
        ...typeRowProps.answers[0],
        correct: true,
        title: 'testA',
      });
      expect(typeRowProps.updateAnswer).toHaveBeenNthCalledWith(2, {
        ...typeRowProps.answers[1],
        correct: true,
        title: 'testB',
      });
      expect(typeRowProps.updateAnswer).toHaveBeenNthCalledWith(3, {
        ...typeRowProps.answers[2],
        correct: true,
        title: 'testC',
      });
      expect(typeRowProps.updateField).toHaveBeenCalledWith({ problemType: ProblemTypeKeys.NUMERIC });
    });

    test('onClick Multi-select to Text Input', () => {
      output = hooks.typeRowHooks({
        ...typeRowProps,
        typeKey: ProblemTypeKeys.TEXTINPUT,
      });
      output.onClick();
      expect(typeRowProps.setBlockTitle).toHaveBeenCalledWith(ProblemTypes[ProblemTypeKeys.TEXTINPUT].title);
      expect(typeRowProps.updateAnswer).toHaveBeenNthCalledWith(1, { ...typeRowProps.answers[0], title: 'testA' });
      expect(typeRowProps.updateAnswer).toHaveBeenNthCalledWith(2, { ...typeRowProps.answers[1], title: 'testB' });
      expect(typeRowProps.updateAnswer).toHaveBeenNthCalledWith(3, { ...typeRowProps.answers[2], title: 'testC' });
      expect(typeRowProps.updateField).toHaveBeenCalledWith({ problemType: ProblemTypeKeys.TEXTINPUT });
    });

    test('typeRowHooks sets localized block title when formatMessage is provided', () => {
      const mockSetBlockTitle = jest.fn();
      const mockUpdateField = jest.fn();
      const mockUpdateAnswer = jest.fn();
      const mockFormatMessage = (msg) => `localized-${msg.id || msg.defaultMessage || msg}`;
      const props = {
        answers: [],
        blockTitle: 'localized-problem.multiplechoiceresponse.title', // Simulate a localized title
        correctAnswerCount: 1,
        problemType: ProblemTypeKeys.SINGLESELECT,
        setBlockTitle: mockSetBlockTitle,
        typeKey: ProblemTypeKeys.MULTISELECT,
        updateField: mockUpdateField,
        updateAnswer: mockUpdateAnswer,
        formatMessage: mockFormatMessage,
      };
      jest.spyOn(problemConstants, 'getProblemTypes').mockImplementation((fmt) => ({
        [ProblemTypeKeys.SINGLESELECT]: { title: fmt({ id: 'problem.multiplechoiceresponse.title' }) },
        [ProblemTypeKeys.MULTISELECT]: { title: fmt({ id: 'problem.choiceresponse.title' }) },
      }));
      const hook = hooks.typeRowHooks(props);
      hook.onClick();
      expect(mockSetBlockTitle).toHaveBeenCalledWith('localized-problem.choiceresponse.title');
      expect(mockUpdateField).toHaveBeenCalledWith({ problemType: ProblemTypeKeys.MULTISELECT });
    });
  });
  test('handleConfirmEditorSwitch hook', () => {
    const switchEditor = jest.fn();
    const setConfirmOpen = jest.fn();
    window.scrollTo = jest.fn();
    hooks.handleConfirmEditorSwitch({
      switchEditor,
      setConfirmOpen,
    });
    expect(switchEditor).toHaveBeenCalled();
    expect(setConfirmOpen).toHaveBeenCalledWith(false);
    expect(window.scrollTo).toHaveBeenCalled();
  });
});
