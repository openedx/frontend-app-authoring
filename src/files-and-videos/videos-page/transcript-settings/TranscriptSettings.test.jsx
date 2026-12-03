import {
  fireEvent,
  initializeMocks,
  render,
  screen,
  waitFor,
  within,
} from '@src/testUtils';
import userEvent from '@testing-library/user-event';
import TranscriptSettings from './TranscriptSettings';
import { courseId, generateTranscriptsApiResponse } from '../factories/mockApiResponses';
import { getApiBaseUrl, getVideosUrl } from '../data/api';
import { useVideosPageSettings } from '../data/apiHooks';
import messages from './messages';

const defaultProps = {
  isTranscriptSettingsOpen: true,
  closeTranscriptSettings: jest.fn(),
  courseId,
};

let axiosMock;

// Like on the videos page, the settings panel is only rendered once the page settings are loaded.
const LoadedTranscriptSettings = (props) => {
  const { isSuccess } = useVideosPageSettings(courseId);
  return isSuccess ? <TranscriptSettings {...props} /> : null;
};

const renderComponent = async (apiOverrides = {}, props = defaultProps) => {
  axiosMock.onGet(getVideosUrl(courseId)).reply(200, generateTranscriptsApiResponse(apiOverrides));
  const result = render(<LoadedTranscriptSettings {...props} />);
  await screen.findByText(messages.transcriptSettingsTitle.defaultMessage);
  return result;
};

const cielo24Preferences = {
  active_transcript_preferences: {
    provider: 'Cielo24',
    cielo24_fidelity: '',
    cielo24_turnaround: '',
    preferred_languages: [],
    three_play_turnaround: '',
    video_source_language: '',
  },
};

describe('TranscriptSettings', () => {
  let user;

  beforeEach(() => {
    user = userEvent.setup();
    ({ axiosMock } = initializeMocks());
  });

  describe('default behaviors', () => {
    it('should have Transcript settings title', async () => {
      await renderComponent();
      const header = screen.getByText(messages.transcriptSettingsTitle.defaultMessage);

      expect(header).toBeVisible();
    });

    it('should change view to order form', async () => {
      await renderComponent();
      const orderButton = screen.getByText(messages.orderTranscriptsTitle.defaultMessage);
      await user.click(orderButton);
      const selectableButtons = screen.getAllByLabelText('none radio')[0];

      expect(selectableButtons).toBeVisible();
    });

    it('should return to order transcript collapsible', async () => {
      await renderComponent();
      const orderButton = screen.getByText(messages.orderTranscriptsTitle.defaultMessage);
      await user.click(orderButton);
      const selectableButtons = screen.getAllByLabelText('none radio')[0];

      expect(selectableButtons).toBeVisible();

      const backButton = screen.getByLabelText('back button to main transcript settings view');
      await user.click(backButton);
      await waitFor(() => {
        expect(screen.queryByLabelText('back button to main transcript settings view')).toBeNull();
      });
    });

    it('discard changes should call closeTranscriptSettings', async () => {
      await renderComponent();
      const orderButton = screen.getByText(messages.orderTranscriptsTitle.defaultMessage);
      await user.click(orderButton);
      const discardButton = screen.getByText(messages.discardSettingsLabel.defaultMessage);
      await user.click(discardButton);

      expect(defaultProps.closeTranscriptSettings).toHaveBeenCalled();
    });
  });

  describe('loading saved preference', () => {
    it('should load page with Cielo24 selected', async () => {
      await renderComponent(cielo24Preferences);
      const orderButton = screen.getByText(messages.orderTranscriptsTitle.defaultMessage);
      await user.click(orderButton);
      const cielo24Button = screen.getByText(messages.cieloLabel.defaultMessage);

      expect(within(cielo24Button).getByLabelText('Cielo24 radio')).toHaveProperty('checked', true);
    });
  });

  describe('delete transcript preferences', () => {
    beforeEach(async () => {
      await renderComponent(cielo24Preferences);
      const orderButton = screen.getByText(messages.orderTranscriptsTitle.defaultMessage);
      await user.click(orderButton);
      const noneButton = screen.getAllByLabelText('none radio')[0];

      await user.click(noneButton);
    });

    it('api should succeed', async () => {
      const updateButton = screen.getByText(messages.updateSettingsLabel.defaultMessage);

      axiosMock.onDelete(`${getApiBaseUrl()}/transcript_preferences/${courseId}`).reply(204);
      await user.click(updateButton);
      await waitFor(() => {
        expect(axiosMock.history.delete).toHaveLength(1);
      });
      expect(screen.queryByText('Failed to update order transcripts settings.')).toBeNull();
    });

    it('should show error alert', async () => {
      const updateButton = screen.getByText(messages.updateSettingsLabel.defaultMessage);

      axiosMock.onDelete(`${getApiBaseUrl()}/transcript_preferences/${courseId}`).reply(404);
      await user.click(updateButton);

      expect(await screen.findByText('Failed to update order transcripts settings.')).toBeVisible();
    });
  });

  describe('reopening the settings', () => {
    it('clears the previous error', async () => {
      const { rerender } = await renderComponent(cielo24Preferences);
      await user.click(screen.getByText(messages.orderTranscriptsTitle.defaultMessage));
      await user.click(screen.getAllByLabelText('none radio')[0]);
      axiosMock.onDelete(`${getApiBaseUrl()}/transcript_preferences/${courseId}`).reply(404);
      await user.click(screen.getByText(messages.updateSettingsLabel.defaultMessage));
      expect(await screen.findByText('Failed to update order transcripts settings.')).toBeVisible();

      rerender(<LoadedTranscriptSettings {...defaultProps} isTranscriptSettingsOpen={false} />);
      rerender(<LoadedTranscriptSettings {...defaultProps} />);

      await waitFor(() => {
        expect(screen.queryByText('Failed to update order transcripts settings.')).toBeNull();
      });
    });
  });

  describe('with no credentials set', () => {
    beforeEach(async () => {
      await renderComponent();
      const orderButton = screen.getByText(messages.orderTranscriptsTitle.defaultMessage);
      await user.click(orderButton);
    });

    it('should ask for Cielo24 or 3Play Media credentials', async () => {
      const cielo24Button = screen.getAllByLabelText('Cielo24 radio')[0];
      await user.click(cielo24Button);
      const cieloCredentialMessage = screen.getByTestId('cieloCredentialMessage');

      expect(cieloCredentialMessage).toBeVisible();

      const threePlayMediaButton = screen.getAllByLabelText('3PlayMedia radio')[0];
      await user.click(threePlayMediaButton);
      const threePlayMediaCredentialMessage = screen.getByTestId('threePlayMediaCredentialMessage');

      expect(threePlayMediaCredentialMessage).toBeVisible();
    });

    describe('api succeeds', () => {
      it('should update cielo24 credentials', async () => {
        const cielo24Button = screen.getAllByLabelText('Cielo24 radio')[0];
        await user.click(cielo24Button);

        const firstInput = screen.getByLabelText(messages.cieloApiKeyLabel.defaultMessage);
        const secondInput = screen.getByLabelText(messages.cieloUsernameLabel.defaultMessage);
        const updateButton = screen.getByText(messages.updateSettingsLabel.defaultMessage);

        await user.type(firstInput, 'apiKey');
        await user.type(secondInput, 'username');
        await user.tab(); // The inputs save their value on blur
        expect(updateButton).not.toHaveAttribute('disabled');

        axiosMock.onPost(`${getApiBaseUrl()}/transcript_credentials/${courseId}`).reply(200);
        fireEvent.click(updateButton);

        // With credentials saved, the form asks for the transcript preferences instead.
        expect(await screen.findByText(messages.cieloFidelityLabel.defaultMessage)).toBeVisible();
        expect(screen.queryByTestId('cieloCredentialMessage')).toBeNull();
        expect(JSON.parse(axiosMock.history.post[0].data)).toEqual({
          api_key: 'apiKey',
          global: false,
          provider: 'Cielo24',
          username: 'username',
        });
      });

      it('should update 3Play Media credentials', async () => {
        const threePlayButton = screen.getAllByLabelText('3PlayMedia radio')[0];
        await user.click(threePlayButton);

        const updateButton = screen.getByText(messages.updateSettingsLabel.defaultMessage);
        const firstInput = screen.getByLabelText(messages.threePlayMediaApiKeyLabel.defaultMessage);
        const secondInput = screen.getByLabelText(messages.threePlayMediaApiSecretLabel.defaultMessage);

        await user.type(firstInput, 'apiKey');
        await user.type(secondInput, 'secretKey');
        await user.tab(); // The inputs save their value on blur
        expect(updateButton).not.toHaveAttribute('disabled');

        axiosMock.onPost(`${getApiBaseUrl()}/transcript_credentials/${courseId}`).reply(200);
        fireEvent.click(updateButton);

        expect(await screen.findByText(messages.threePlayMediaTurnaroundLabel.defaultMessage)).toBeVisible();
        expect(screen.queryByTestId('threePlayMediaCredentialMessage')).toBeNull();
      });
    });

    describe('api fails', () => {
      it('should show error alert on Cielo24 credentials update', async () => {
        const cielo24Button = screen.getAllByLabelText('Cielo24 radio')[0];
        await user.click(cielo24Button);

        const firstInput = screen.getByLabelText(messages.cieloApiKeyLabel.defaultMessage);
        const secondInput = screen.getByLabelText(messages.cieloUsernameLabel.defaultMessage);
        const updateButton = screen.getByText(messages.updateSettingsLabel.defaultMessage);

        await user.type(firstInput, 'apiKey');
        await user.type(secondInput, 'username');
        await user.tab(); // The inputs save their value on blur
        expect(updateButton).not.toHaveAttribute('disabled');

        axiosMock.onPost(`${getApiBaseUrl()}/transcript_credentials/${courseId}`).reply(503);
        fireEvent.click(updateButton);

        expect(await screen.findByText('Failed to update Cielo24 credentials.')).toBeVisible();
      });

      it('should show error alert on 3PlayMedia credentials update', async () => {
        const threePlayButton = screen.getAllByLabelText('3PlayMedia radio')[0];
        await user.click(threePlayButton);

        const updateButton = screen.getByText(messages.updateSettingsLabel.defaultMessage);
        const firstInput = screen.getByLabelText(messages.threePlayMediaApiKeyLabel.defaultMessage);
        const secondInput = screen.getByLabelText(messages.threePlayMediaApiSecretLabel.defaultMessage);

        await user.type(firstInput, 'apiKey');
        await user.type(secondInput, 'secretKey');
        await user.tab(); // The inputs save their value on blur
        expect(updateButton).not.toHaveAttribute('disabled');

        axiosMock.onPost(`${getApiBaseUrl()}/transcript_credentials/${courseId}`).reply(404);
        fireEvent.click(updateButton);

        expect(await screen.findByText('Failed to update 3PlayMedia credentials.')).toBeVisible();
      });
    });
  });

  describe('with credentials set', () => {
    beforeEach(async () => {
      await renderComponent({ transcript_credentials: { cielo24: true, '3PlayMedia': true } });
      const orderButton = screen.getByText(messages.orderTranscriptsTitle.defaultMessage);
      await user.click(orderButton);
    });

    const fillCielo24Form = async () => {
      const cielo24Button = screen.getAllByLabelText('Cielo24 radio')[0];
      await user.click(cielo24Button);
      await user.click(screen.getByText(messages.cieloTurnaroundPlaceholder.defaultMessage));
      await user.click(screen.getByText('Priority (24 hours)'));

      await user.click(screen.getByText(messages.cieloFidelityPlaceholder.defaultMessage));
      await user.click(screen.getByText('Premium (95% accuracy)'));

      await user.click(screen.getAllByText(messages.cieloSourceLanguagePlaceholder.defaultMessage)[0]);
      await user.click(screen.getByText('English'));

      await user.click(screen.getByText(messages.cieloTranscriptLanguagePlaceholder.defaultMessage));
      await user.click(screen.getAllByText('English')[2]);
    };

    const fillThreePlayFormWithSpanish = async () => {
      const threePlayButton = screen.getAllByLabelText('3PlayMedia radio')[0];
      await user.click(threePlayButton);
      await user.click(screen.getByText(messages.threePlayMediaTurnaroundPlaceholder.defaultMessage));
      await user.click(screen.getByText('2 hours'));

      await user.click(screen.getByText(messages.threePlayMediaSourceLanguagePlaceholder.defaultMessage));
      await user.click(screen.getByText('Spanish'));

      await user.click(screen.getByText(messages.threePlayMediaTranscriptLanguagePlaceholder.defaultMessage));
      await user.click(screen.getAllByText('English')[1]);
    };

    it('should not show credentials request for Cielo24 and 3Play Media', async () => {
      const cielo24Button = screen.getAllByLabelText('Cielo24 radio')[0];
      await user.click(cielo24Button);
      const cieloCredentialMessage = screen.queryByTestId('cieloCredentialMessage');

      expect(cieloCredentialMessage).toBeNull();

      const threePlayMediaButton = screen.getAllByLabelText('3PlayMedia radio')[0];
      await user.click(threePlayMediaButton);
      const threePlayMediaCredentialMessage = screen.queryByTestId('threePlayMediaCredentialMessage');

      expect(threePlayMediaCredentialMessage).toBeNull();
    });

    describe('api succeeds', () => {
      it('should update cielo24 preferences', async () => {
        const apiResponse = {
          video_source_language: 'en',
          cielo24_turnaround: 'PRIORITY',
          cielo24_fidelity: 'PREMIUM',
          preferred_languages: ['en'],
          provider: 'Cielo24',
          global: false,
        };
        await fillCielo24Form();
        const updateButton = screen.getByText(messages.updateSettingsLabel.defaultMessage);
        expect(updateButton).not.toHaveAttribute('disabled');

        axiosMock.onPost(`${getApiBaseUrl()}/transcript_preferences/${courseId}`).reply(200, apiResponse);
        fireEvent.click(updateButton);

        await waitFor(() => {
          expect(axiosMock.history.post).toHaveLength(1);
        });
        expect(JSON.parse(axiosMock.history.post[0].data)).toMatchObject({
          cielo24_fidelity: 'PREMIUM',
          cielo24_turnaround: 'PRIORITY',
          provider: 'Cielo24',
          global: false,
        });
        expect(screen.getByText(messages.cieloFidelityLabel.defaultMessage)).toBeVisible();
        expect(screen.queryByText('Failed to update Cielo24 transcripts settings.')).toBeNull();
      });

      it('should update 3Play Media preferences with english as source language', async () => {
        const apiResponse = {
          video_source_language: 'en',
          three_play_turnaround: 'two_hour',
          preferred_languages: ['ar', 'fr'],
          provider: '3PlayMedia',
          global: false,
        };
        const threePlayButton = screen.getAllByLabelText('3PlayMedia radio')[0];
        await user.click(threePlayButton);
        await user.click(screen.getByText(messages.threePlayMediaTurnaroundPlaceholder.defaultMessage));
        await user.click(screen.getByText('2 hours'));

        await user.click(screen.getByText(messages.threePlayMediaSourceLanguagePlaceholder.defaultMessage));
        await user.click(screen.getByText('English'));

        await user.click(screen.getByText(messages.threePlayMediaTranscriptLanguagePlaceholder.defaultMessage));
        await user.click(screen.getByText('Arabic'));
        await user.click(screen.getByText('French'));
        await user.click(screen.getAllByText('Arabic')[0]);

        const updateButton = screen.getByText(messages.updateSettingsLabel.defaultMessage);
        expect(updateButton).not.toHaveAttribute('disabled');

        axiosMock.onPost(`${getApiBaseUrl()}/transcript_preferences/${courseId}`).reply(200, apiResponse);
        fireEvent.click(updateButton);
        await waitFor(() => {
          expect(axiosMock.history.post).toHaveLength(1);
        });
        expect(screen.queryByText('Failed to update 3PlayMedia transcripts settings.')).toBeNull();
      });

      it('should update 3Play Media preferences with spanish as source language', async () => {
        const apiResponse = {
          video_source_language: 'es',
          three_play_turnaround: 'two_hour',
          preferred_languages: ['en'],
          provider: '3PlayMedia',
          global: false,
        };
        await fillThreePlayFormWithSpanish();
        const updateButton = screen.getByText(messages.updateSettingsLabel.defaultMessage);
        expect(updateButton).not.toHaveAttribute('disabled');

        axiosMock.onPost(`${getApiBaseUrl()}/transcript_preferences/${courseId}`).reply(200, apiResponse);
        fireEvent.click(updateButton);
        await waitFor(() => {
          expect(axiosMock.history.post).toHaveLength(1);
        });
        expect(screen.queryByText('Failed to update 3PlayMedia transcripts settings.')).toBeNull();
      });
    });

    describe('api fails', () => {
      it('should show error alert on Cielo24 preferences update', async () => {
        await fillCielo24Form();
        const updateButton = screen.getByText(messages.updateSettingsLabel.defaultMessage);
        expect(updateButton).not.toHaveAttribute('disabled');

        axiosMock.onPost(`${getApiBaseUrl()}/transcript_preferences/${courseId}`).reply(503);
        fireEvent.click(updateButton);

        expect(await screen.findByText('Failed to update Cielo24 transcripts settings.')).toBeVisible();
      });

      it('should show error alert with default message on 3PlayMedia preferences update', async () => {
        await fillThreePlayFormWithSpanish();
        const updateButton = screen.getByText(messages.updateSettingsLabel.defaultMessage);
        expect(updateButton).not.toHaveAttribute('disabled');

        axiosMock.onPost(`${getApiBaseUrl()}/transcript_preferences/${courseId}`).reply(404);
        fireEvent.click(updateButton);

        expect(await screen.findByText('Failed to update 3PlayMedia transcripts settings.')).toBeVisible();
      });

      it('should show error alert with the server message on 3PlayMedia preferences update', async () => {
        await fillThreePlayFormWithSpanish();
        const updateButton = screen.getByText(messages.updateSettingsLabel.defaultMessage);
        expect(updateButton).not.toHaveAttribute('disabled');

        axiosMock.onPost(`${getApiBaseUrl()}/transcript_preferences/${courseId}`).reply(404, {
          error: 'Invalid turnaround.',
        });
        fireEvent.click(updateButton);

        expect(await screen.findByText('Invalid turnaround.')).toBeVisible();
      });
    });
  });

  describe('Translations component success', () => {
    it('displays AI translations component if enabled', async () => {
      await renderComponent({ is_ai_translations_enabled: true });
      const component = screen.getByTestId('translations-component');
      expect(component).toBeInTheDocument();
    });
  });
});
