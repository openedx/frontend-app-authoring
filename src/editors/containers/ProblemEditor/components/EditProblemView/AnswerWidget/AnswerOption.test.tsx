import React from 'react';
import userEvent from '@testing-library/user-event';
import { screen, initializeMocks, waitFor } from '@src/testUtils';
import { ProblemTypeKeys } from '@src/editors/data/constants/problem';
import { renderWithProblemState, WithPendingImage } from '../../../problemEditorTestUtils';
import AnswerOption from './AnswerOption';

jest.mock(
  '@src/editors/sharedComponents/ExpandableTextArea',
  () => ({ id, images }) =>
    jest.requireActual('react').createElement('expandabletextarea', {
      id,
      'data-images': Object.keys(images).join(','),
    }),
);

describe('AnswerOption', () => {
  const answerWithOnlyFeedback = {
    id: 'A',
    title: 'Answer 1',
    correct: true,
    selectedFeedback: 'some feedback',
    isAnswerRange: true,
  };
  const answerWithSelectedUnselectedFeedback = {
    id: 'B',
    title: 'Answer 2',
    correct: true,
    selectedFeedback: 'selected feedback',
    unselectedFeedback: 'unselected feedback',
    isAnswerRange: false,
  };
  const answerRange = {
    id: 'A',
    title: 'Answer Range 1',
    correct: true,
    selectedFeedback: 'selected feedback',
    unselectedFeedback: 'unselected feedback',
    isAnswerRange: true,
  };

  const renderAnswerOption = (problemType: string, answer: Record<string, any>, hasSingleAnswer = false) =>
    renderWithProblemState(<AnswerOption hasSingleAnswer={hasSingleAnswer} answer={answer} />, {
      problemState: { problemType: problemType as any, answers: [answer], correctAnswerCount: answer.correct ? 1 : 0 },
    });

  beforeEach(() => {
    initializeMocks();
    (window as any).tinymce.get = jest.fn(() => []);
  });

  test('renders a rich text answer with a delete button, which deletes it', async () => {
    const user = userEvent.setup();
    const { container, getProblemState } = renderAnswerOption(ProblemTypeKeys.SINGLESELECT, {
      ...answerWithOnlyFeedback,
      id: 'B',
    });
    expect(container.querySelector('expandabletextarea#answer-B')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete answer' }));
    // The last answer is replaced with a blank one
    expect(getProblemState().answers).toEqual([expect.objectContaining({ id: 'A', title: '' })]);
    expect(getProblemState().isDirty).toBe(true);
  });

  test('offers the images picked while creating the problem', async () => {
    const answer = { ...answerWithOnlyFeedback, id: 'B' };
    const { container } = renderWithProblemState(
      <WithPendingImage name="picked.png">
        <AnswerOption hasSingleAnswer={false} answer={answer} />
      </WithPendingImage>,
      {
        learningContextId: 'lib:Org:LIB',
        blockId: '',
        problemState: { problemType: ProblemTypeKeys.SINGLESELECT, answers: [answer], correctAnswerCount: 1 },
      },
    );
    await waitFor(() =>
      expect(container.querySelector('expandabletextarea#answer-B'))
        .toHaveAttribute('data-images', 'picked.png')
    );
  });

  test('renders the answer letter, and marks the answer incorrect when unchecked', async () => {
    const user = userEvent.setup();
    const { getProblemState } = renderAnswerOption(ProblemTypeKeys.MULTISELECT, answerWithSelectedUnselectedFeedback);
    expect(screen.getByText(answerWithSelectedUnselectedFeedback.id)).toBeInTheDocument();
    await user.click(screen.getByRole('checkbox'));
    expect(getProblemState().answers[0].correct).toBe(false);
    expect(getProblemState().correctAnswerCount).toEqual(0);
  });

  test('renders a text answer for a dropdown problem, and updates it', async () => {
    const user = userEvent.setup();
    const { getProblemState } = renderAnswerOption(ProblemTypeKeys.DROPDOWN, answerWithOnlyFeedback, true);
    const textbox = screen.getByRole('textbox');
    expect(textbox).toHaveValue(answerWithOnlyFeedback.title);
    await user.type(textbox, '!');
    expect(getProblemState().answers[0].title).toEqual('Answer 1!');
  });

  test('renders an answer range for numeric input, and flags an invalid range', () => {
    renderAnswerOption(ProblemTypeKeys.NUMERIC, answerRange);
    expect(screen.getByRole('textbox')).toHaveValue(answerRange.title);
    expect(screen.getByText(/Error: Invalid range format/)).toBeInTheDocument();
  });

  test('shows numeric error feedback when the server says the answer is not numeric', async () => {
    const user = userEvent.setup();
    const { axiosMock } = initializeMocks();
    axiosMock.onPost(/validate\/numerical-input/).reply(200, { is_valid: false });
    renderAnswerOption(ProblemTypeKeys.NUMERIC, { ...answerWithOnlyFeedback, isAnswerRange: false });
    await user.type(screen.getByRole('textbox'), 'x');
    await waitFor(() =>
      expect(
        screen.getByText(
          'Error: This input type only supports numeric answers. Did you mean to make a Text input or Math expression input problem?',
        ),
      ).toBeInTheDocument()
    );
  });
});
