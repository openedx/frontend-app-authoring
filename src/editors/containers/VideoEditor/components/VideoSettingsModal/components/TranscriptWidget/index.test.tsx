import React from 'react';
import {
  fireEvent,
  initializeMocks,
  screen,
  userEvent,
  waitFor,
} from '@src/testUtils';
import { createIntl } from 'react-intl';
import * as urls from '@src/editors/data/services/cms/urls';
import type { VideoState } from '@src/editors/containers/VideoEditor/data/videoState';
import {
  courseBlockId,
  libraryId,
  renderWithVideoEditor,
  studioEndpointUrl,
} from '@src/editors/containers/VideoEditor/videoEditorTestRender';
import TranscriptWidget, { hooks } from './index';

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];
const transcriptUrl = urls.videoTranscripts({ studioEndpointUrl, blockId: courseBlockId });
const intl = createIntl({ locale: 'en', messages: {} });

const renderWidget = (videoState: Partial<VideoState> = {}, options: Record<string, any> = {}) => {
  const stateRef = { current: null } as React.MutableRefObject<VideoState | null>;
  const result = renderWithVideoEditor(<TranscriptWidget />, { videoState, stateRef, ...options });
  return { ...result, stateRef };
};

describe('TranscriptWidget', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  describe('hooks', () => {
    describe('transcriptLanguages', () => {
      test('empty list of transcripts returns None', () => {
        expect(hooks.transcriptLanguages([], intl)).toEqual('None');
      });
      test('unset gives an empty string', () => {
        expect(hooks.transcriptLanguages(['', ''], intl)).toEqual('');
      });
      test('en, fr gives English, French', () => {
        expect(hooks.transcriptLanguages(['en', 'fr'], intl)).toEqual('English, French');
      });
    });
    describe('hasTranscripts', () => {
      test('null returns false', () => {
        expect(hooks.hasTranscripts(null)).toEqual(false);
      });
      test('empty list returns false', () => {
        expect(hooks.hasTranscripts([])).toEqual(false);
      });
      test('content returns true', () => {
        expect(hooks.hasTranscripts(['en'])).toEqual(true);
      });
    });
    describe('onAddNewTranscript', () => {
      const updateField = jest.fn();
      test('null returns [empty string]', () => {
        hooks.onAddNewTranscript({ transcripts: null, updateField });
        expect(updateField).toHaveBeenCalledWith({ transcripts: [''] });
      });
      test('transcripts return list with blank added', () => {
        hooks.onAddNewTranscript({ transcripts: ['en', 'fr'], updateField });
        expect(updateField).toHaveBeenCalledWith({ transcripts: ['en', 'fr', ''] });
      });
    });
  });

  describe('component', () => {
    it('invites adding a first transcript when there is none', () => {
      renderWidget();
      expect(screen.getByText('Add video transcripts (.srt files only) for improved accessibility.'))
        .toBeInTheDocument();
      expect(screen.queryByText(/We found transcript for this video on YouTube/)).not.toBeInTheDocument();
    });

    it('offers to import the YouTube transcript when it can be imported, and the offer can be dismissed', () => {
      const { container } = renderWidget({ allowTranscriptImport: true });
      expect(screen.getByText('We found transcript for this video on YouTube. Would you like to import it now?'))
        .toBeInTheDocument();
      fireEvent.click(container.querySelector('.btn-icon-primary')!);
      expect(screen.queryByText(/We found transcript for this video on YouTube/)).not.toBeInTheDocument();
    });

    it('lists the transcripts, and sets the download and show-by-default options', () => {
      const { stateRef } = renderWidget({
        transcripts: ['en'],
        allowTranscriptDownloads: false,
        showTranscriptByDefault: true,
      });
      expect(screen.getAllByText('English').length).toBeGreaterThan(0);
      const downloads = screen.getByRole('checkbox', { name: 'Allow transcript downloads' });
      const showByDefault = screen.getByRole('checkbox', { name: 'Show transcript in the video player by default' });
      expect(downloads).not.toBeChecked();
      expect(showByDefault).toBeChecked();
      fireEvent.click(downloads);
      fireEvent.click(showByDefault);
      expect(stateRef.current).toMatchObject({ allowTranscriptDownloads: true, showTranscriptByDefault: false });
    });

    it('adds a transcript row without a language', () => {
      const { stateRef } = renderWidget({ transcripts: ['en'] });
      fireEvent.click(screen.getByRole('button', { name: 'Add a transcript' }));
      expect(stateRef.current?.transcripts).toEqual(['en', '']);
      expect(screen.getByText('Select Language')).toBeInTheDocument();
    });

    it('uploads a transcript for the language picked for a new row', async () => {
      axiosMock.onPost(transcriptUrl).reply(200, { edx_video_id: 'vid' });
      const pickerClick = jest.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {});
      const user = userEvent.setup();
      const { container, stateRef } = renderWidget({ videoId: 'vid', transcripts: [''] });
      await user.click(screen.getByRole('button', { name: 'Languages' }));
      await user.click(screen.getByRole('button', { name: 'French' }));
      const input = container.querySelector('input.upload[type="file"]') as HTMLInputElement;
      await user.upload(input, new File(['1'], 'fr.srt'));
      await waitFor(() => expect(stateRef.current?.transcripts).toEqual(['fr']));
      pickerClick.mockRestore();
    });

    it('shows an error when an upload fails', async () => {
      axiosMock.onPost(transcriptUrl).reply(500);
      const pickerClick = jest.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {});
      const user = userEvent.setup();
      const { container } = renderWidget({ videoId: 'vid', transcripts: [''] });
      await user.click(screen.getByRole('button', { name: 'Languages' }));
      await user.click(screen.getByRole('button', { name: 'French' }));
      const input = container.querySelector('input.upload[type="file"]') as HTMLInputElement;
      await user.upload(input, new File(['1'], 'fr.srt'));
      expect(await screen.findByText('Failed to upload transcript. Please try again.')).toBeInTheDocument();
      pickerClick.mockRestore();
    });

    it('deletes a transcript once confirmed, and shows an error when that fails', async () => {
      axiosMock.onDelete(transcriptUrl).replyOnce(500).onDelete(transcriptUrl).reply(200);
      const { stateRef } = renderWidget({ videoId: 'vid', transcripts: ['en'] });
      const deleteOnce = async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Actions dropdown' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
        expect(screen.getByText('Are you sure you want to delete this transcript?')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
      };
      await deleteOnce();
      expect(await screen.findByText('Failed to delete transcript. Please try again.')).toBeInTheDocument();
      expect(stateRef.current?.transcripts).toEqual(['en']);
      await deleteOnce();
      await waitFor(() => expect(stateRef.current?.transcripts).toEqual([]));
    });

    it('asks to save first when creating a block', () => {
      renderWidget({}, { learningContextId: libraryId, blockId: '' });
      expect(screen.getByText('Transcripts')).toBeInTheDocument();
      expect(screen.getByText('To add transcripts, save and reopen this video')).toBeInTheDocument();
    });
  });
});
