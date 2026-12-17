import {
  act,
  fireEvent,
  initializeMocks,
  render,
  screen,
  waitFor,
  within,
} from '@src/testUtils';
import userEvent from '@testing-library/user-event';
import saveAs from 'file-saver';

import TranscriptTab from './TranscriptTab';
import { courseId, generateTranscriptsApiResponse } from '../factories/mockApiResponses';
import { getApiBaseUrl, getVideosUrl } from '../data/api';
import { useCourseVideos } from '../data/apiHooks';
import messages from './messages';
import transcriptRowMessages from './transcript-item/messages';
import editorMessages from '../transcript-editor/messages';
import VideosPageProvider from '../VideosPageContext';

jest.mock('file-saver');

const videoId = 'mOckID0';
const uploadUrl = `${getApiBaseUrl()}/transcript_upload/`;
const deleteUrl = (language) => `${getApiBaseUrl()}/transcript_delete/${courseId}/${videoId}/${language}`;
const downloadUrl = (language) =>
  `${getApiBaseUrl()}/transcript_download/?edx_video_id=${videoId}&language_code=${language}`;

let axiosMock;

// Like in the info modal of the videos page, the tab shows the video as it is in the list of videos.
const VideoTranscriptTab = () => {
  const { data: videos } = useCourseVideos(courseId);
  return videos ? <TranscriptTab video={videos[0]} /> : null;
};

const renderComponent = async (transcripts = []) => {
  axiosMock.onGet(getVideosUrl(courseId)).reply(200, generateTranscriptsApiResponse({ transcripts }));
  render(
    <VideosPageProvider courseId={courseId}>
      <VideoTranscriptTab />
    </VideosPageProvider>,
  );
  await screen.findByText(messages.uploadButtonLabel.defaultMessage);
};

const openAddForm = async () => {
  const addButton = screen.getByText(messages.uploadButtonLabel.defaultMessage);
  await act(async () => {
    fireEvent.click(addButton);
  });
};

const selectLanguage = async (languageText, dropdownEl = null) => {
  const dropdown = dropdownEl || screen.getByTestId('language-select-dropdown');
  await act(async () => {
    fireEvent.click(dropdown);
  });
  const allMatches = screen.getAllByText(languageText);
  const option = allMatches.find(el => el.closest('.pgn__menu')) || allMatches[allMatches.length - 1];
  await act(async () => {
    fireEvent.click(option);
  });
};

describe('TranscriptTab', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  describe('with no transcripts preloaded', () => {
    it('should have add transcript button', async () => {
      await renderComponent();
      const addButton = screen.getByText(messages.uploadButtonLabel.defaultMessage);
      const transcriptRow = screen.queryByTestId('transcript-', { exact: false });
      expect(addButton).toBeInTheDocument();
      expect(transcriptRow).toBeNull();
    });

    it('should open and cancel new transcript form', async () => {
      await renderComponent();
      await openAddForm();

      expect(screen.getByText(messages.newTranscriptTitle.defaultMessage)).toBeVisible();

      const cancelButton = screen.getByText(messages.cancelButtonLabel.defaultMessage);
      await act(async () => {
        fireEvent.click(cancelButton);
      });

      expect(screen.queryByText(messages.newTranscriptTitle.defaultMessage)).toBeNull();
    });

    describe('adding a transcript', () => {
      const srtContent = '1\n00:00:00,000 --> 00:00:01,000\nTest\n';
      const file = new File([srtContent], 'download.srt', { type: 'text/srt' });

      const submitNewTranscript = async (language) => {
        const user = userEvent.setup();
        await openAddForm();
        await selectLanguage(language);

        await act(async () => {
          fireEvent.click(screen.getByText(messages.uploadFileLabel.defaultMessage));
        });
        const fileInputs = document.querySelectorAll('input[type="file"]');
        await act(async () => {
          await user.upload(fileInputs[fileInputs.length - 1], file);
        });
        await screen.findByText('download.srt');

        const submitButton = screen.getByText(messages.addTranscriptButtonLabel.defaultMessage);
        await act(async () => {
          fireEvent.click(submitButton);
        });
      };

      it('should upload new transcript', async () => {
        await renderComponent();
        axiosMock.onPost(uploadUrl).reply(204);

        await submitNewTranscript('Arabic');

        expect(await screen.findByText(messages.newTranscriptAddedLabel.defaultMessage)).toBeInTheDocument();
        expect(await screen.findByTestId('transcript-ar')).toBeInTheDocument();
        expect(screen.queryByText(messages.newTranscriptTitle.defaultMessage)).toBeNull();
      });

      it('should show default error message on upload failure, and let the user retry', async () => {
        await renderComponent();
        axiosMock.onPost(uploadUrl).replyOnce(404);

        await submitNewTranscript('Arabic');

        expect(await screen.findByText(messages.addTranscriptFailedLabel.defaultMessage)).toBeVisible();
        // The form stays open, so the error alert of the tab is hidden
        expect(screen.getByText(messages.newTranscriptTitle.defaultMessage)).toBeVisible();
        expect(screen.queryByText('Failed to add ar.')).toBeNull();

        // Trying again with the same file works
        axiosMock.onPost(uploadUrl).replyOnce(204);
        const user = userEvent.setup();
        await act(async () => {
          fireEvent.click(screen.getByText(messages.uploadFileLabel.defaultMessage));
        });
        const fileInputs = document.querySelectorAll('input[type="file"]');
        await act(async () => {
          await user.upload(fileInputs[fileInputs.length - 1], file);
        });
        await screen.findByText('download.srt');
        await act(async () => {
          fireEvent.click(screen.getByText(messages.addTranscriptButtonLabel.defaultMessage));
        });

        expect(await screen.findByTestId('transcript-ar')).toBeInTheDocument();
        expect(screen.queryByText(messages.addTranscriptFailedLabel.defaultMessage)).toBeNull();
      });
    });
  });

  describe('with one transcript preloaded', () => {
    beforeEach(async () => {
      await renderComponent(['ar']);
    });

    it('should contain transcript row', () => {
      const addButton = screen.getByText(messages.uploadButtonLabel.defaultMessage);
      const transcriptRow = screen.getByTestId('transcript-ar');
      expect(addButton).toBeInTheDocument();
      expect(transcriptRow).toBeInTheDocument();
    });

    describe('deleting the transcript', () => {
      beforeEach(async () => {
        const menuButton = screen.getByTestId('ar-transcript-menu');
        await waitFor(() => {
          fireEvent.click(menuButton);
        });

        const deleteButton = screen.getByText(transcriptRowMessages.deleteTranscript.defaultMessage).closest('button');
        fireEvent.click(deleteButton);
      });

      const confirmDelete = async () => {
        const confirmButton = screen.getAllByText(transcriptRowMessages.confirmDeleteLabel.defaultMessage)
          .find(el => el.closest('.btn-danger') || el.classList.contains('btn-danger'));
        await act(async () => {
          fireEvent.click(confirmButton);
        });
      };

      it('should open delete confirmation modal and cancel delete', async () => {
        const cancelButton = screen.getByText(transcriptRowMessages.cancelDeleteLabel.defaultMessage);
        await waitFor(() => {
          fireEvent.click(cancelButton);
        });
        expect(screen.queryByText(transcriptRowMessages.deleteConfirmationHeader.defaultMessage)).toBeNull();
      });

      it('should delete the transcript', async () => {
        axiosMock.onDelete(deleteUrl('ar')).reply(204);
        await confirmDelete();

        await waitFor(() => {
          expect(screen.queryByTestId('transcript-ar')).toBeNull();
        });
        expect(screen.queryByText(transcriptRowMessages.deleteConfirmationHeader.defaultMessage)).toBeNull();
        expect(axiosMock.history.delete).toHaveLength(1);
      });

      it('should show error message on delete failure', async () => {
        axiosMock.onDelete(deleteUrl('ar')).reply(404);
        await confirmDelete();

        expect(await screen.findByText('Failed to delete ar transcript.', { exact: false })).toBeVisible();
        expect(screen.queryByText(transcriptRowMessages.deleteConfirmationHeader.defaultMessage)).toBeNull();
        expect(screen.getByTestId('transcript-ar')).toBeInTheDocument();
      });
    });

    describe('downloading the transcript', () => {
      let downloadButton;
      beforeEach(async () => {
        const menuButton = screen.getByTestId('ar-transcript-menu');
        await waitFor(() => {
          fireEvent.click(menuButton);
        });
        downloadButton = screen.getByText(
          transcriptRowMessages.downloadTranscript.defaultMessage,
        ).closest('button');
      });

      it('should download transcript', async () => {
        axiosMock.onGet(downloadUrl('ar')).reply(200, 'string of transcript');
        await act(async () => {
          fireEvent.click(downloadButton);
        });
        await waitFor(() => {
          expect(saveAs).toHaveBeenCalledWith(expect.any(Blob), 'mOckID0.mp4-ar.srt');
        });
      });

      it('should show error message on download failure', async () => {
        axiosMock.onGet(downloadUrl('ar')).reply(404);
        await act(async () => {
          fireEvent.click(downloadButton);
        });
        expect(await screen.findByText('Failed to download mOckID0.mp4-ar.srt.', { exact: false })).toBeVisible();
      });
    });
  });

  describe('with multiple transcripts preloaded', () => {
    describe('replacing a transcript', () => {
      const srtContent = '1\n00:00:00,000 --> 00:00:01,000\nTest\n';
      const file = new File([srtContent], 'download.srt', { type: 'text/srt' });

      beforeEach(async () => {
        await renderComponent(['fr', 'ar']);

        const dropdownButtons = screen.getAllByTestId('language-select-dropdown');
        await selectLanguage('English', dropdownButtons[0]);

        const menuButton = screen.getByTestId('ar-transcript-menu');
        await waitFor(() => {
          fireEvent.click(menuButton);
        });
        const replaceButton = screen.getByText(
          transcriptRowMessages.replaceTranscript.defaultMessage,
        ).closest('button');
        fireEvent.click(replaceButton);
      });

      const uploadReplacement = async () => {
        const user = userEvent.setup();
        await act(async () => {
          const fileInputs = document.querySelectorAll('input[type="file"]');
          await user.upload(fileInputs[0], file);
        });
      };

      it('should replace transcript', async () => {
        axiosMock.onPost(uploadUrl).reply(204);
        await uploadReplacement();

        expect(await screen.findByTestId('transcript-en')).toBeInTheDocument();
        expect(screen.getByTestId('transcript-fr')).toBeInTheDocument();
        expect(screen.queryByTestId('transcript-ar')).toBeNull();
        expect(screen.getByText(messages.newTranscriptAddedLabel.defaultMessage)).toBeInTheDocument();
      });

      it('should show error message on replace failure', async () => {
        axiosMock.onPost(uploadUrl).reply(404);
        await uploadReplacement();

        expect(await screen.findByText('Failed to replace ar with en.', { exact: false })).toBeVisible();
        expect(screen.getByTestId('transcript-ar')).toBeInTheDocument();
      });

      it('should show the server error message on replace failure', async () => {
        axiosMock.onPost(uploadUrl).reply(400, { error: 'Invalid transcript file.' });
        await uploadReplacement();

        expect(await screen.findByText('Invalid transcript file.', { exact: false })).toBeVisible();
      });
    });
  });

  describe('add transcript form interactions', () => {
    const srt = '1\n00:00:01,000 --> 00:00:02,000\nHello\n';
    const chooseFile = async (file) => {
      await act(async () => {
        fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: file ? [file] : [] } });
      });
    };

    it('shows the selected SRT and lets the user remove it before submitting', async () => {
      await renderComponent();
      await openAddForm();
      await chooseFile(new File([srt], 'valid.srt', { type: 'text/srt' }));
      expect(await screen.findByText('valid.srt')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: messages.removeSelectedFileLabel.defaultMessage }));
      await waitFor(() => expect(screen.queryByText('valid.srt')).not.toBeInTheDocument());
    });

    it('rejects an invalid SRT file on add', async () => {
      await renderComponent();
      await openAddForm();
      await chooseFile(new File(['not an srt'], 'bad.srt', { type: 'text/srt' }));
      expect(await screen.findByText(messages.invalidSrtFormat.defaultMessage)).toBeInTheDocument();
      expect(screen.queryByText('bad.srt')).not.toBeInTheDocument();
    });

    it('ignores an empty file selection', async () => {
      await renderComponent();
      await openAddForm();
      await chooseFile(null);
      expect(screen.queryByText(messages.invalidSrtFormat.defaultMessage)).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: messages.addTranscriptButtonLabel.defaultMessage })).toBeDisabled();
    });

    it('filters the language list from the search box and reports no results', async () => {
      await renderComponent();
      await openAddForm();
      await act(async () => {
        fireEvent.click(screen.getByTestId('language-select-dropdown'));
      });
      const search = screen.getByPlaceholderText(transcriptRowMessages.searchLanguagesPlaceholder.defaultMessage);
      fireEvent.change(search, { target: { value: 'zzzz' } });
      expect(screen.getByText(transcriptRowMessages.noLanguageResults.defaultMessage)).toBeInTheDocument();
      fireEvent.change(search, { target: { value: 'Eng' } });
      const options = screen.getAllByText('English');
      await act(async () => {
        fireEvent.click(options[options.length - 1]);
      });
      expect(screen.getByTestId('language-select-dropdown')).toHaveTextContent('English');
    });

    it('submits a new transcript, then shows a dismissible success toast', async () => {
      axiosMock.onPost(uploadUrl).reply(204);
      await renderComponent();
      await openAddForm();
      await chooseFile(new File([srt], 'valid.srt', { type: 'text/srt' }));
      await screen.findByText('valid.srt');

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: messages.addTranscriptButtonLabel.defaultMessage }));
      });
      expect(await screen.findByText(messages.newTranscriptAddedLabel.defaultMessage)).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /close/i }));
      await waitFor(() =>
        expect(screen.queryByText(messages.newTranscriptAddedLabel.defaultMessage)).not.toBeInTheDocument()
      );
    });
  });

  describe('transcript row interactions', () => {
    // The row's hidden file input is rendered as a sibling of the row element, first in document order.
    const rowFileInput = () => document.querySelectorAll('input[type="file"]')[0];

    it('rejects an invalid SRT file on replace', async () => {
      await renderComponent(['ar']);
      await act(async () => {
        fireEvent.change(rowFileInput(), { target: { files: [new File(['nope'], 'bad.srt', { type: 'text/srt' })] } });
      });
      expect(await screen.findByText(messages.invalidSrtFormat.defaultMessage)).toBeInTheDocument();
    });

    it('ignores an empty replace selection', async () => {
      await renderComponent(['ar']);
      await act(async () => {
        fireEvent.change(rowFileInput(), { target: { files: [] } });
      });
      expect(screen.queryByText(messages.invalidSrtFormat.defaultMessage)).not.toBeInTheDocument();
    });

    it('opens the transcript editor from the row menu and closes it again', async () => {
      axiosMock.onGet(/edx_video_id/).reply(200, '');
      await renderComponent(['ar']);
      const row = screen.getByTestId('transcript-ar');
      fireEvent.click(within(row).getByRole('button', { name: 'Actions dropdown' }));
      await act(async () => {
        fireEvent.click(await screen.findByText(transcriptRowMessages.editTranscript.defaultMessage));
      });
      expect(await screen.findByRole('button', { name: editorMessages.insertCueLabel.defaultMessage }))
        .toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: editorMessages.cancelButtonLabel.defaultMessage }));
      await waitFor(() =>
        expect(screen.queryByRole('button', { name: editorMessages.insertCueLabel.defaultMessage })).not
          .toBeInTheDocument()
      );
    });
  });
});
