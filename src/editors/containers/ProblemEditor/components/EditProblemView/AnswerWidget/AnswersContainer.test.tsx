import React from 'react';
import userEvent from '@testing-library/user-event';

import { ProblemTypeKeys } from '@src/editors/data/constants/problem';
import { screen, initializeMocks } from '@src/testUtils';
import { renderWithProblemState } from '../../../problemEditorTestUtils';
import AnswersContainer from './AnswersContainer';

jest.mock('./AnswerOption', () => jest.fn(({ answer }) => <div>AnswerOption-{answer.id}</div>));

const answers = [
  { id: 'A', isAnswerRange: false, correct: true },
  { id: 'B', isAnswerRange: false, correct: true },
];

describe('AnswersContainer', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('renders AnswerOption for each answer', () => {
    renderWithProblemState(<AnswersContainer problemType={ProblemTypeKeys.MULTISELECT} />, {
      problemState: { problemType: ProblemTypeKeys.MULTISELECT, answers },
    });
    expect(screen.getByText('AnswerOption-A')).toBeInTheDocument();
    expect(screen.getByText('AnswerOption-B')).toBeInTheDocument();
  });

  it('counts the correct answers when it mounts', () => {
    const { getProblemState } = renderWithProblemState(
      <AnswersContainer problemType={ProblemTypeKeys.MULTISELECT} />,
      { problemState: { problemType: ProblemTypeKeys.MULTISELECT, answers, correctAnswerCount: 0 } },
    );
    expect(getProblemState().correctAnswerCount).toEqual(2);
  });

  it('adds an answer with the add answer button', async () => {
    const user = userEvent.setup();
    renderWithProblemState(<AnswersContainer problemType={ProblemTypeKeys.MULTISELECT} />, {
      problemState: { problemType: ProblemTypeKeys.MULTISELECT, answers },
    });
    await user.click(screen.getByRole('button', { name: 'Add answer' }));
    expect(screen.getByText('AnswerOption-C')).toBeInTheDocument();
  });

  it('offers an answer or an answer range for numeric input', async () => {
    const user = userEvent.setup();
    const { getProblemState } = renderWithProblemState(<AnswersContainer problemType={ProblemTypeKeys.NUMERIC} />, {
      problemState: { problemType: ProblemTypeKeys.NUMERIC, answers: [answers[0]] },
    });
    const toggle = screen.getByRole('button', { name: 'Add answer' });
    expect(toggle.closest('.dropdown')).toBeInTheDocument();

    await user.click(toggle);
    await user.click(screen.getByRole('button', { name: 'Add answer range' }));
    expect(getProblemState().answers).toEqual([expect.objectContaining({ id: 'A', isAnswerRange: true })]);

    const [dropdownToggle, addAnswerItem] = screen.getAllByRole('button', { name: 'Add answer' });
    await user.click(dropdownToggle);
    await user.click(addAnswerItem);
    expect(getProblemState().answers.map(answer => answer.id)).toEqual(['A', 'B']);
  });
});
