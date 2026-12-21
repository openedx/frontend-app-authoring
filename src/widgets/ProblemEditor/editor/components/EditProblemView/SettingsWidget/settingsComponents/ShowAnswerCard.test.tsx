import React from 'react';
import { getSiteConfig, setSiteConfig } from '@openedx/frontend-base';
import app from '@src/app';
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

  test('links to the course advanced settings, in a new tab', () => {
    editorRender(<ShowAnswerCard {...props} />, courseOptions);
    fireEvent.click(screen.getByText('Show answer'));
    const link = screen.getByRole('link', { name: /Set a default value in advanced settings/ });
    expect(link).toHaveAttribute('href', '/course/sOMEcouRseId/settings/advanced#showanswer');
    expect(link).toHaveAttribute('target', '_blank');
  });

  test('links to the advanced settings page where the site has it', () => {
    // Authoring's routes at `/authoring`, in a site served under `/site`.
    setSiteConfig({ ...getSiteConfig(), apps: [app] });
    editorRender(<ShowAnswerCard {...props} />, {
      ...courseOptions,
      routerProps: { basename: '/site', initialEntries: ['/site/authoring/course/sOMEcouRseId/editor/problem/x'] },
    });
    fireEvent.click(screen.getByText('Show answer'));
    expect(screen.getByRole('link', { name: /Set a default value in advanced settings/ }))
      .toHaveAttribute('href', '/site/authoring/course/sOMEcouRseId/settings/advanced#showanswer');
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
