import React from 'react';
import { getSiteConfig } from '@openedx/frontend-base';
import {
  screen,
  initializeMocks,
  fireEvent,
} from '@src/testUtils';
import { editorRender } from '@src/editors/editorTestRender';
import ResetCard from './ResetCard';
import * as hooks from '../hooks';

describe('ResetCard', () => {
  const resetText =
    'Determines whether a \'Reset\' button is shown so the user may reset their answer, generally for use in practice or formative assessments.';
  const props = {
    showResetButton: false,
    updateSettings: jest.fn().mockName('args.updateSettings'),
  };
  const courseOptions = {
    learningContextId: 'course-v1:Org+COURSE+RUN',
    blockType: 'problem',
  };

  beforeEach(() => {
    initializeMocks();
  });

  describe('behavior', () => {
    it('calls resetCardHooks when initialized', () => {
      jest.spyOn(hooks, 'resetCardHooks');
      editorRender(<ResetCard {...props} />, courseOptions);
      expect(hooks.resetCardHooks).toHaveBeenCalledWith(props.updateSettings);
    });

    it('updates the setting when a button is clicked', () => {
      editorRender(<ResetCard {...props} />, courseOptions);
      fireEvent.click(screen.getByText('Show reset option'));
      fireEvent.click(screen.getByRole('button', { name: 'True' }));
      expect(props.updateSettings).toHaveBeenCalledWith({ showResetButton: true });
    });
  });

  describe('renders', () => {
    test('renders reset true setting card', () => {
      editorRender(<ResetCard {...props} showResetButton />, courseOptions);
      expect(screen.getByText('Show reset option')).toBeInTheDocument();
      expect(screen.getByText('True')).toBeInTheDocument();
    });

    test('renders reset false setting card', () => {
      editorRender(<ResetCard {...props} />, courseOptions);
      expect(screen.getByText('Show reset option')).toBeInTheDocument();
      expect(screen.getByText('False')).toBeInTheDocument();
    });

    test('falls back to the default value', () => {
      editorRender(<ResetCard {...props} showResetButton={null} defaultValue />, courseOptions);
      expect(screen.getByText('True')).toBeInTheDocument();
    });

    test('renders link to the course advanced settings when not in a library', () => {
      editorRender(<ResetCard {...props} />, courseOptions);
      const resetOption = screen.getByText('Show reset option');
      expect(resetOption).toBeInTheDocument();
      fireEvent.click(resetOption);
      expect(screen.getByText(resetText)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Set a default value in advanced settings in a new tab' }))
        .toHaveAttribute(
          'href',
          `${getSiteConfig().cmsBaseUrl}/settings/advanced/course-v1:Org+COURSE+RUN#show_reset_button`,
        );
    });

    test('do not render link when isLibrary is true', () => {
      editorRender(<ResetCard {...props} />, { learningContextId: 'lib:Org:LIB', blockType: 'problem' });
      const resetOption = screen.getByText('Show reset option');
      expect(resetOption).toBeInTheDocument();
      fireEvent.click(resetOption);
      expect(screen.getByText(resetText)).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Set a default value in advanced settings in a new tab' })).not
        .toBeInTheDocument();
    });
  });
});
