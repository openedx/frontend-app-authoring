import React from 'react';
import { getSiteConfig } from '@openedx/frontend-base';
import {
  screen,
  initializeMocks,
  fireEvent,
} from '@src/testUtils';
import { editorRender } from '@src/editors/editorTestRender';
import ScoringCard from './ScoringCard';
import { GradingMethodKeys } from '../../../../../../data/constants/problem';

const courseOptions = {
  learningContextId: 'course-v1:Org+COURSE+RUN',
  blockType: 'problem',
};
const render = (ui, options = courseOptions) => editorRender(ui, options);

describe('ScoringCard', () => {
  const scoring = {
    weight: 1.5,
    attempts: {
      unlimited: false,
      number: 5,
    },
    gradingMethod: GradingMethodKeys.LAST_SCORE,
    updateSettings: jest.fn().mockName('args.updateSettings'),
  };

  const props = {
    scoring,
    defaultValue: 1,
    updateSettings: jest.fn(),
  };

  beforeEach(() => {
    initializeMocks();
  });

  test('render the component', () => {
    render(<ScoringCard {...props} />);
    expect(screen.getByText('Scoring')).toBeInTheDocument();
  });

  test('should not render advance settings link when isLibrary is true', () => {
    render(<ScoringCard {...props} />, { learningContextId: 'lib:Org:LIB', blockType: 'problem' });
    fireEvent.click(screen.getByText('Scoring'));
    expect(screen.queryByText('Set a default value in advanced settings')).not.toBeInTheDocument();
  });

  test('should render advance settings link when isLibrary is false', () => {
    render(<ScoringCard {...props} />);
    fireEvent.click(screen.getByText('Scoring'));
    expect(screen.getByText('Set a default value in advanced settings').closest('a')).toHaveAttribute(
      'href',
      `${getSiteConfig().cmsBaseUrl}/settings/advanced/course-v1:Org+COURSE+RUN#max_attempts`,
    );
  });

  test('should call updateSettings when clicking points button', () => {
    render(<ScoringCard {...props} scoring={{ ...scoring, weight: 0 }} />);
    fireEvent.click(screen.getByText('Scoring'));
    const pointsButton = screen.getByRole('spinbutton', { name: 'Points' });
    expect(pointsButton).toBeInTheDocument();
    expect(pointsButton.value).toBe('0');
    fireEvent.change(pointsButton, { target: { value: '0.1' } });
    expect(props.updateSettings).toHaveBeenCalled();
  });

  test('should call updateSettings when changing grading method', () => {
    render(<ScoringCard {...props} />);
    fireEvent.click(screen.getByText('Scoring'));
    const gradingSelect = screen.getByRole('combobox', { name: 'Grading Method' });
    expect(gradingSelect).toBeInTheDocument();
    expect(gradingSelect.value).toBe(GradingMethodKeys.LAST_SCORE);

    fireEvent.change(gradingSelect, { target: { value: GradingMethodKeys.HIGHEST_SCORE } });
    expect(props.updateSettings).toHaveBeenCalled();
  });

  test('should call updateSettings when clicking attempts button', () => {
    const scoringUnlimited = { ...scoring, attempts: { unlimited: true, number: 0 } };
    render(<ScoringCard {...props} scoring={scoringUnlimited} />);
    fireEvent.click(screen.getByText('Scoring'));
    fireEvent.click(screen.getByText('Attempts'));
    const attemptsButton = screen.getByRole('spinbutton', { name: 'Points' });
    expect(attemptsButton).toBeInTheDocument();
    expect(attemptsButton.value).toBe('1.5');
    fireEvent.change(attemptsButton, { target: { value: '2' } });
    expect(props.updateSettings).toHaveBeenCalled();
  });

  test('should display checked checkbox when unlimited is true', () => {
    const scoringUnlimited = { ...scoring, attempts: { unlimited: true, number: 0 } };
    render(<ScoringCard {...props} scoring={scoringUnlimited} />);
    fireEvent.click(screen.getByText('Scoring'));
    const checkbox = screen.getByRole('checkbox', { name: 'Unlimited attempts' });
    expect(checkbox).toBeChecked();
    fireEvent.click(checkbox);
    expect(props.updateSettings).toHaveBeenCalled();
  });
});
