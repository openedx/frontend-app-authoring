import React from 'react';
import { getSiteConfig } from '@openedx/frontend-base';
import {
  screen,
  initializeMocks,
  fireEvent,
} from '@src/testUtils';
import { editorRender } from '@src/editors/editorTestRender';
import ShowAnswerCard from './ShowAnswerCard';
import * as hooks from '../hooks';

describe('ShowAnswerCard', () => {
  const showAnswer = {
    on: 'after_attempts',
    afterAttempts: 5,
  };

  const props = {
    showAnswer,
    defaultValue: 'finished',
    updateSettings: jest.fn(),
  };
  const courseOptions = {
    learningContextId: 'sOMEcouRseId',
    blockId: 'block-v1:Org+COURSE+RUN+type@problem+block@test-block',
    blockType: 'problem',
  };

  beforeEach(() => {
    initializeMocks();
  });

  test('show answer setting card', () => {
    editorRender(<ShowAnswerCard {...props} />, courseOptions);
    expect(screen.getByText('Show answer')).toBeInTheDocument();
  });

  test('calls useAnswerSettings when initialized', () => {
    jest.spyOn(hooks, 'useAnswerSettings');
    editorRender(<ShowAnswerCard {...props} />, courseOptions);
    expect(screen.getByText('Show answer')).toBeInTheDocument();
    expect(hooks.useAnswerSettings).toHaveBeenCalledWith(showAnswer, props.updateSettings);
  });

  test('links to the course advanced settings', () => {
    editorRender(<ShowAnswerCard {...props} />, courseOptions);
    fireEvent.click(screen.getByText('Show answer'));
    expect(screen.getByRole('link', { name: /Set a default value in advanced settings/ }))
      .toHaveAttribute('href', `${getSiteConfig().cmsBaseUrl}/settings/advanced/sOMEcouRseId#showanswer`);
  });

  test('marks the default option', () => {
    editorRender(<ShowAnswerCard {...props} />, courseOptions);
    fireEvent.click(screen.getByText('Show answer'));
    expect(screen.getByRole('option', { name: 'Finished (Default)' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Always' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Always (Default)' })).not.toBeInTheDocument();
  });

  test('has no advanced settings link in a library', () => {
    editorRender(<ShowAnswerCard {...props} />, { learningContextId: 'lib:Org:LIB', blockType: 'problem' });
    fireEvent.click(screen.getByText('Show answer'));
    expect(screen.queryByRole('link', { name: /Set a default value in advanced settings/ })).not.toBeInTheDocument();
  });
});
