import { userEvent } from '@testing-library/user-event';
import MockAdapter from 'axios-mock-adapter';
import saveAs from 'file-saver';

import { Helmet } from 'react-helmet';

import {
  render,
  act,
  defaultUser,
  fireEvent,
  screen,
  waitFor,
  within,
  initializeMocks,
} from '@src/testUtils';
import { getHttpClient, getSiteConfig } from '@openedx/frontend-base';
import { getCourseDetailsUrl } from '@src/data/api';
import { RequestStatus } from '@src/data/constants';

import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import VideosPage from './VideosPage';
import {
  generateFetchVideosApiResponse,
  generateEmptyApiResponse,
  generateNewVideoApiResponse,
  generateAddVideoApiResponse,
  getStatusValue,
  courseId,
} from './factories/mockApiResponses';

import { getVideosUrl, getCourseVideosApiUrl, getApiBaseUrl } from './data/api';
import videoMessages from './messages';
import messages from '@src/files-and-videos/generic/messages';

let axiosMock: MockAdapter;
let axiosUnauthenticateMock: MockAdapter;
let file: File;
jest.mock('file-saver');
// jsdom does not load images, so skip resampling the thumbnail and upload it as it is.
jest.mock('./data/utils', () => ({
  ...jest.requireActual('./data/utils'),
  resampleFile: ({ file: thumbnail, videoId, addVideoThumbnail }) => addVideoThumbnail({ file: thumbnail, videoId }),
}));

const renderComponent = () => {
  render(
    <CourseAuthoringProvider courseId={courseId}>
      <VideosPage />
    </CourseAuthoringProvider>,
    {
      path: '/course/:courseId/*',
      routerProps: {
        initialEntries: [`/course/${courseId}/videos`],
      },
      params: { courseId },
    },
  );
};

const renderWithVideos = async (status: string) => {
  const videosData = generateFetchVideosApiResponse();
  axiosMock.onGet(getVideosUrl(courseId)).reply(getStatusValue(status), videosData);

  videosData.previous_uploads.forEach((video) => {
    axiosMock.onGet(`${getVideosUrl(courseId)}/${video.edx_video_id}/usage`).reply(200, { usageLocations: [] });
  });

  renderComponent();

  // Finish loading the expected files into the data table before returning,
  // because loading new files can disrupt things like accessing file menus.
  if (status === RequestStatus.SUCCESSFUL || status === RequestStatus.IN_PROGRESS) {
    const numFiles = 3;
    expect(await screen.findByText(`Showing ${numFiles} of ${numFiles}`)).toBeInTheDocument();
    // Wait for the usage of the videos too
    await screen.findByTestId('video-thumbnail-mOckID1');
  }
};

const renderWithoutVideos = async (status: string) => {
  axiosMock.onGet(getVideosUrl(courseId)).reply(getStatusValue(status), generateEmptyApiResponse());
  renderComponent();
  await screen.findByText(videoMessages.heading.defaultMessage);
  if (status === RequestStatus.SUCCESSFUL) {
    await screen.findByTestId('files-dropzone');
  }
};

/**
 * Pick files with the input of the "Add videos" button: the only one that accepts several files.
 * (`user.upload()` would pass a fake `FileList` with extra enumerable fields.)
 */
const addFiles = async (...files: File[]) => {
  const input = screen.getAllByLabelText(messages.fileInputAriaLabel.defaultMessage)
    .find((element) => (element as HTMLInputElement).multiple)!;
  await act(async () => {
    fireEvent.change(input, { target: { files } });
  });
};

const getThumbnailInput = (videoId: string) =>
  screen.getByTestId(`video-thumbnail-${videoId}`).closest('.video-thumbnail')!
    .querySelector<HTMLInputElement>('input[type="file"]')!;

const getCardIds = () =>
  screen.getAllByTestId(/^grid-card-/).map((card) => card.getAttribute('data-testid')!.replace('grid-card-', ''));

const getUploadStatusPosts = () =>
  axiosMock.history.post
    .filter((request) => request.url === getCourseVideosApiUrl(courseId) && Array.isArray(JSON.parse(request.data)))
    .map((request) => JSON.parse(request.data)[0]);

const openFileMenu = (videoId: string, itemLabel: string) => {
  const videoMenuButton = screen.getByTestId(`file-menu-dropdown-${videoId}`);
  fireEvent.click(within(videoMenuButton).getByLabelText('file-menu-toggle'));
  fireEvent.click(screen.getByText(itemLabel));
};

describe('Videos page', () => {
  describe('empty state', () => {
    beforeEach(async () => {
      const mocks = initializeMocks();
      axiosMock = mocks.axiosMock;
      axiosUnauthenticateMock = new MockAdapter(getHttpClient());
      file = new File(['(⌐□_□)'], 'download.mp4', { type: 'video/mp4' });
      global.localStorage.clear();
    });

    it('should return placeholder component', async () => {
      await renderWithVideos(RequestStatus.DENIED);
      expect(await screen.findByTestId('under-construction-placeholder')).toBeVisible();
    });

    it('wraps the placeholder in the page\'s one main landmark', async () => {
      await renderWithVideos(RequestStatus.DENIED);
      const placeholder = await screen.findByTestId('under-construction-placeholder');
      expect(screen.getAllByRole('main')).toHaveLength(1);
      expect(screen.getByRole('main')).toContainElement(placeholder);
    });

    it('sets the page title and renders the page as its one main landmark', async () => {
      axiosMock
        .onGet(getCourseDetailsUrl(courseId, defaultUser.username))
        .reply(200, { course_id: courseId, name: 'Demonstration Course' });
      await renderWithoutVideos(RequestStatus.SUCCESSFUL);

      await waitFor(() => {
        expect(Helmet.peek().title).toEqual(`Videos | Demonstration Course | ${getSiteConfig().siteName}`);
      });
      expect(screen.getAllByRole('main')).toHaveLength(1);
      const main = screen.getByRole('main');
      expect(main).toContainElement(screen.getByText(videoMessages.heading.defaultMessage));
      expect(main).toContainElement(screen.getByTestId('files-dropzone'));
    });

    it('shows a loading error in the page\'s one main landmark', async () => {
      await renderWithoutVideos(RequestStatus.FAILED);
      const error = await screen.findByText('Failed to load videos', { exact: false });
      expect(screen.getAllByRole('main')).toHaveLength(1);
      expect(screen.getByRole('main')).toContainElement(error);
    });

    it('should not render transcript settings button', async () => {
      await renderWithoutVideos(RequestStatus.SUCCESSFUL);
      expect(screen.queryByText(videoMessages.transcriptSettingsButtonLabel.defaultMessage)).not.toBeInTheDocument();
    });

    it('should have Video uploads title', async () => {
      await renderWithoutVideos(RequestStatus.SUCCESSFUL);
      expect(screen.getByText(videoMessages.heading.defaultMessage)).toBeVisible();
    });

    it('should render dropzone', async () => {
      await renderWithoutVideos(RequestStatus.SUCCESSFUL);
      expect(screen.getByTestId('files-dropzone')).toBeVisible();

      expect(screen.queryByTestId('files-data-table')).toBeNull();
    });

    it('should upload a single file', async () => {
      await renderWithoutVideos(RequestStatus.SUCCESSFUL);
      const dropzone = screen.getByTestId('files-dropzone');
      axiosMock.onPost(getCourseVideosApiUrl(courseId)).reply(204, generateNewVideoApiResponse());
      axiosUnauthenticateMock.onPut('http://testing.org').reply(200);
      axiosMock.onGet(getCourseVideosApiUrl(courseId)).reply(200, generateAddVideoApiResponse());
      axiosMock.onGet(`${getVideosUrl(courseId)}/mOckID4/usage`).reply(200, { usageLocations: [] });
      await act(async () => {
        Object.defineProperty(dropzone, 'files', {
          value: [file],
        });
        fireEvent.drop(dropzone);
      });

      expect(await screen.findByTestId('files-data-table')).toBeVisible();
      expect(screen.queryByTestId('files-dropzone')).toBeNull();
      expect(screen.getByText('mOckID4.mov')).toBeInTheDocument();
    });
  });

  describe('valid videos', () => {
    beforeEach(async () => {
      const mocks = initializeMocks();
      axiosMock = mocks.axiosMock;
      axiosUnauthenticateMock = new MockAdapter(getHttpClient());
      file = new File(['(⌐□_□)'], 'download.png', { type: 'image/png' });
      global.localStorage.clear();
      global.localStorage.setItem('videosCurrentView', 'card');
    });

    describe('table view', () => {
      it('should render transcript settings button', async () => {
        await renderWithVideos(RequestStatus.SUCCESSFUL);
        const transcriptSettingsButton = screen.getByText(videoMessages.transcriptSettingsButtonLabel.defaultMessage);
        expect(transcriptSettingsButton).toBeVisible();

        fireEvent.click(transcriptSettingsButton);

        expect(screen.getByLabelText('close settings')).toBeVisible();
      });

      it('should render table with gallery card', async () => {
        await renderWithVideos(RequestStatus.SUCCESSFUL);
        expect(screen.getByTestId('files-data-table')).toBeVisible();

        expect(screen.getByTestId('grid-card-mOckID1')).toBeVisible();
      });

      it('should switch table to list view', async () => {
        await renderWithVideos(RequestStatus.SUCCESSFUL);
        expect(screen.getByTestId('files-data-table')).toBeVisible();

        expect(screen.getByTestId('grid-card-mOckID1')).toBeVisible();

        expect(screen.queryByRole('table')).toBeNull();

        const listButton = screen.getByLabelText('List');
        fireEvent.click(listButton);
        expect(screen.queryByTestId('grid-card-mOckID1')).toBeNull();

        expect(screen.getByRole('table')).toBeVisible();
      });

      it('should show the list view when none was picked yet', async () => {
        global.localStorage.clear();
        await renderWithVideos(RequestStatus.SUCCESSFUL);

        expect(screen.getByRole('table')).toBeVisible();
        expect(screen.queryByTestId('grid-card-mOckID1')).toBeNull();
      });

      it('should update video thumbnail', async () => {
        const user = userEvent.setup({ applyAccept: false });
        await renderWithVideos(RequestStatus.SUCCESSFUL);
        axiosMock.onPost(`${getApiBaseUrl()}/video_images/${courseId}/mOckID1`).reply(200, { image_url: '/url' });
        const thumbnail = new File(['test'], 'sOMEUrl.jpg', { type: 'image/jpg' });

        await user.upload(getThumbnailInput('mOckID1'), thumbnail);

        await waitFor(() => {
          expect(screen.getByAltText('mOckID1.mp4 video thumbnail')).toHaveAttribute(
            'src',
            `${getApiBaseUrl()}/url`,
          );
        });
        expect(screen.queryByText('Error')).toBeNull();
      });

      it('should no render thumbnail upload button', async () => {
        await renderWithVideos(RequestStatus.SUCCESSFUL);
        const addThumbnailButton = screen.queryByTestId('video-thumbnail-mOckID5');

        expect(addThumbnailButton).toBeNull();
      });

      it('should show which videos are used in the course', async () => {
        const videosData = generateFetchVideosApiResponse();
        axiosMock.onGet(getVideosUrl(courseId)).reply(200, videosData);
        axiosMock.onGet(`${getVideosUrl(courseId)}/mOckID1/usage`).reply(200, {
          usage_locations: [{ display_location: 'subsection - unit / block', url: 'base/unit_id#block_id' }],
        });
        axiosMock.onGet(`${getVideosUrl(courseId)}/mOckID5/usage`).reply(200, { usage_locations: [] });
        axiosMock.onGet(`${getVideosUrl(courseId)}/mOckID3/usage`).reply(200, { usage_locations: [] });
        renderComponent();
        await screen.findByText('Showing 3 of 3');

        const filterButton = screen.getByText(messages.sortButtonLabel.defaultMessage);
        fireEvent.click(filterButton);
        const sortAndFilterModal = screen.getByRole('dialog', { name: 'Sort and Filter' });
        fireEvent.click(within(sortAndFilterModal).getByText(videoMessages.activeCheckboxLabel.defaultMessage));
        fireEvent.click(screen.getByText(messages.applySortButton.defaultMessage));

        await waitFor(() => {
          expect(getCardIds()).toEqual(['mOckID1']);
        });
      });

      describe('with videos with backend status in_progress', () => {
        it('should render video with in progress status', async () => {
          await renderWithVideos(RequestStatus.IN_PROGRESS);
          expect(screen.getByText('Failed')).toBeVisible();
          expect(screen.queryByText('In Progress')).not.toBeInTheDocument();
        });
      });
    });

    describe('table actions', () => {
      describe('file upload', () => {
        it('should upload a single file', async () => {
          await renderWithVideos(RequestStatus.SUCCESSFUL);

          axiosMock.onPost(getCourseVideosApiUrl(courseId)).reply(204, generateNewVideoApiResponse());
          axiosUnauthenticateMock.onPut('http://testing.org').reply(200);
          axiosMock.onGet(getCourseVideosApiUrl(courseId)).reply(200, generateAddVideoApiResponse());

          await addFiles(file);

          // New videos are listed first
          await waitFor(() => {
            expect(getCardIds()).toEqual(['mOckID4', 'mOckID1', 'mOckID5', 'mOckID3']);
          });
          expect(getUploadStatusPosts()).toEqual([
            { edxVideoId: 'mOckID4', message: 'Upload completed', status: 'upload_completed' },
          ]);
          await waitFor(() => {
            expect(screen.queryByText(videoMessages.videoUploadTrackerModalTitle.defaultMessage)).toBeNull();
          });
          expect(screen.queryByText('Upload error')).toBeNull();
        });

        it('should upload several files and report each one, even when one of them fails', async () => {
          await renderWithVideos(RequestStatus.SUCCESSFUL);
          const goodFile = new File(['(⌐□_□)'], 'good.mp4', { type: 'video/mp4' });
          const badFile = new File(['(⌐□_□)'], 'bad.mp4', { type: 'video/mp4' });

          // The same URL registers each video and receives the upload statuses (an array).
          axiosMock.onPost(getCourseVideosApiUrl(courseId)).reply((config) => {
            const body = JSON.parse(config.data);
            if (Array.isArray(body)) {
              return [200, {}];
            }
            const isGood = body.files[0].file_name === 'good.mp4';
            return [200, {
              files: [{
                edx_video_id: isGood ? 'mOckID4' : 'mOckID6',
                upload_url: isGood ? 'http://testing.org/good' : 'http://testing.org/bad',
              }],
            }];
          });
          axiosUnauthenticateMock.onPut('http://testing.org/good').reply(200);
          axiosUnauthenticateMock.onPut('http://testing.org/bad').reply(500);
          // Only the video that made it shows up in the list.
          axiosMock.onGet(getCourseVideosApiUrl(courseId)).reply(200, generateAddVideoApiResponse());

          await addFiles(goodFile, badFile);

          await waitFor(() => {
            expect(getCardIds()).toEqual(['mOckID4', 'mOckID1', 'mOckID5', 'mOckID3']);
          });
          expect(getUploadStatusPosts()).toHaveLength(2);
          expect(getUploadStatusPosts()).toEqual(expect.arrayContaining([
            { edxVideoId: 'mOckID4', message: 'Upload completed', status: 'upload_completed' },
            { edxVideoId: 'mOckID6', message: 'Upload failed', status: 'upload_failed' },
          ]));
          // The batch counts as failed because one of its files did.
          expect(await screen.findByText('Upload error')).toBeVisible();
          expect(screen.getByText('Failed to upload bad.mp4.', { exact: false })).toBeVisible();
          expect(screen.queryByText('Failed to upload good.mp4.', { exact: false })).toBeNull();
        });

        it('when uploads are in progress, should show dialog and set them to failed on page leave', async () => {
          await renderWithVideos(RequestStatus.SUCCESSFUL);

          axiosMock.onPost(getCourseVideosApiUrl(courseId)).reply(204, generateNewVideoApiResponse());
          // The upload never finishes
          axiosUnauthenticateMock.onPut('http://testing.org').reply(() => new Promise(() => {}));

          await addFiles(file);
          expect(await screen.findByText(videoMessages.videoUploadTrackerModalTitle.defaultMessage)).toBeVisible();
          expect(await screen.findByText('UPLOADING')).toBeVisible();

          let leaveWarning;
          await act(async () => {
            leaveWarning = window.onbeforeunload!(new Event('beforeunload'));
          });
          // An empty string asks the browser to confirm leaving the page
          expect(leaveWarning).toEqual('');
          await waitFor(() => {
            expect(getUploadStatusPosts()).toEqual([
              { edxVideoId: 'mOckID4', message: 'Upload failed', status: 'upload_failed' },
            ]);
          });
        });

        it('should cancel all in-progress and set them to failed', async () => {
          await renderWithVideos(RequestStatus.SUCCESSFUL);

          axiosMock.onPost(getCourseVideosApiUrl(courseId)).reply(204, generateNewVideoApiResponse());
          axiosUnauthenticateMock.onPut('http://testing.org').reply(() => new Promise(() => {}));

          await addFiles(file);
          expect(await screen.findByText('UPLOADING')).toBeVisible();

          const cancelButton = screen.getByText(videoMessages.videoUploadTrackerAlertCancelLabel.defaultMessage);
          await act(async () => {
            fireEvent.click(cancelButton);
          });

          expect(await screen.findByText('Upload error')).toBeVisible();
          expect(screen.getByText('Cancelled upload for download.png.', { exact: false })).toBeVisible();
          await waitFor(() => {
            expect(getUploadStatusPosts()).toEqual([
              { edxVideoId: 'mOckID4', message: 'Upload failed', status: 'upload_failed' },
            ]);
          });
          await waitFor(() => {
            expect(screen.queryByText(videoMessages.videoUploadTrackerModalTitle.defaultMessage)).toBeNull();
          });
        });
      });

      it('should have disabled action buttons', async () => {
        await renderWithVideos(RequestStatus.SUCCESSFUL);
        const actionsButton = screen.getByText(messages.actionsButtonLabel.defaultMessage);

        fireEvent.click(actionsButton);
        await waitFor(() => {
          expect(screen.getByText(messages.downloadTitle.defaultMessage).closest('a')).toHaveClass('disabled');

          expect(screen.getByText(messages.deleteTitle.defaultMessage).closest('a')).toHaveClass('disabled');
        });
      });

      it('delete button should be enabled and delete selected file', async () => {
        await renderWithVideos(RequestStatus.SUCCESSFUL);

        const [selectCardButton] = await screen.findAllByTestId('datatable-select-column-checkbox-cell');
        fireEvent.click(selectCardButton);

        const actionsButton = screen.getByText(messages.actionsButtonLabel.defaultMessage);
        expect(actionsButton).toBeVisible();
        fireEvent.click(actionsButton);

        const deleteButton = screen.getByText(messages.deleteTitle.defaultMessage).closest('a');
        expect(deleteButton).not.toBeNull();
        expect(deleteButton).not.toHaveClass('disabled');

        axiosMock.onDelete(`${getCourseVideosApiUrl(courseId)}/mOckID1`).reply(204);

        fireEvent.click(deleteButton!);
        expect(screen.getByText('Delete mOckID1.mp4')).toBeVisible();
        fireEvent.click(deleteButton!);

        // Wait for the delete confirmation button to appear
        const confirmDeleteButton = await screen.findByRole('button', {
          name: messages.deleteFileButtonLabel.defaultMessage,
        });
        fireEvent.click(confirmDeleteButton);

        expect(screen.queryByText('Delete mOckID1.mp4')).toBeNull();

        await waitFor(() => {
          expect(screen.queryByTestId('grid-card-mOckID1')).toBeNull();
        });
        expect(axiosMock.history.delete).toHaveLength(1);
      });

      it('download button should be enabled and download multiple selected files', async () => {
        await renderWithVideos(RequestStatus.SUCCESSFUL);
        const selectCardButtons = screen.getAllByTestId('datatable-select-column-checkbox-cell');
        fireEvent.click(selectCardButtons[0]);
        fireEvent.click(selectCardButtons[1]);
        const actionsButton = screen.getByText(messages.actionsButtonLabel.defaultMessage);

        fireEvent.click(actionsButton);
        axiosMock.onPut(`${getVideosUrl(courseId)}/download`).reply(200, null);

        const downloadButton = screen.getByText(messages.downloadTitle.defaultMessage).closest('a');
        expect(downloadButton).not.toBeNull();
        expect(downloadButton).not.toHaveClass('disabled');

        await act(async () => {
          fireEvent.click(downloadButton!);
        });
        await waitFor(() => {
          expect(saveAs).toHaveBeenCalledWith(expect.any(Blob), expect.stringContaining(`${courseId}-videos-`));
        });
        expect(screen.queryByText('Error')).toBeNull();
      });

      describe('Sort and filter button', () => {
        beforeEach(async () => {
          await renderWithVideos(RequestStatus.SUCCESSFUL);
          const sortAndFilterButton = screen.getByText(messages.sortButtonLabel.defaultMessage);

          fireEvent.click(sortAndFilterButton);
        });

        describe('sort function', () => {
          it('should be enabled and sort files by name', async () => {
            expect(getCardIds()).toEqual(['mOckID1', 'mOckID5', 'mOckID3']);
            const sortNameAscendingButton = screen.getByText(messages.sortByNameAscending.defaultMessage);
            fireEvent.click(sortNameAscendingButton);

            fireEvent.click(screen.getByText(messages.applySortButton.defaultMessage));

            await waitFor(() => {
              expect(screen.queryByText(messages.sortModalTitleLabel.defaultMessage)).toBeNull();
            });
            expect(getCardIds()).toEqual(['mOckID1', 'mOckID3', 'mOckID5']);
          });

          it('sort button should be enabled and sort files by file size', async () => {
            const sortBySizeDescendingButton = screen.getByText(messages.sortBySizeDescending.defaultMessage);
            fireEvent.click(sortBySizeDescendingButton);

            fireEvent.click(screen.getByText(messages.applySortButton.defaultMessage));

            await waitFor(() => {
              expect(screen.queryByText(messages.sortModalTitleLabel.defaultMessage)).toBeNull();
            });
          });
        });

        describe('filter function', () => {
          it('should filter videos with transcripts', async () => {
            const notTranscribedCheckboxFilter = screen.getByText(
              videoMessages.notTranscribedCheckboxLabel.defaultMessage,
            );
            const transcribedCheckboxFilter = screen.getByText(videoMessages.transcribedCheckboxLabel.defaultMessage);
            fireEvent.click(transcribedCheckboxFilter);
            fireEvent.click(notTranscribedCheckboxFilter);
            fireEvent.click(transcribedCheckboxFilter);

            fireEvent.click(screen.getByText(messages.applySortButton.defaultMessage));

            await waitFor(() => {
              const galleryCards = screen.getAllByTestId('grid-card', { exact: false });
              expect(galleryCards).toHaveLength(1);
            });
          });

          it('should clearAll selections', async () => {
            const sortByNewest = screen.getByText(messages.sortByNewest.defaultMessage);
            const sortBySizeDescendingButton = screen.getByText(messages.sortBySizeDescending.defaultMessage);
            const transcribedCheckboxFilter = screen.getByLabelText(
              videoMessages.transcribedCheckboxLabel.defaultMessage,
            );

            fireEvent.click(sortBySizeDescendingButton);
            fireEvent.click(transcribedCheckboxFilter);

            const clearAllButton = screen.getByText('Clear all');
            fireEvent.click(clearAllButton);

            expect(transcribedCheckboxFilter).toHaveProperty('checked', false);

            expect(within(sortBySizeDescendingButton).getByLabelText('file size descending radio'))
              .toHaveProperty('checked', false);

            expect(within(sortByNewest).getByLabelText('date added descending radio'))
              .toHaveProperty('checked', true);
          });

          it('should remove Transcribed filter chip', async () => {
            const transcribedCheckboxFilter = screen.getByText(videoMessages.transcribedCheckboxLabel.defaultMessage);
            fireEvent.click(transcribedCheckboxFilter);

            fireEvent.click(screen.getByText(messages.applySortButton.defaultMessage));

            const imageFilterChip = await screen.findByRole('button', { name: 'Remove this filter' });
            fireEvent.click(imageFilterChip);

            expect(screen.queryByText(videoMessages.transcribedCheckboxLabel.defaultMessage)).toBeNull();
          });
        });
      });
    });

    describe('card menu actions', () => {
      describe('Info', () => {
        it('should open video info and load where the video is used', async () => {
          await renderWithVideos(RequestStatus.SUCCESSFUL);

          axiosMock.onGet(`${getVideosUrl(courseId)}/mOckID1/usage`)
            .reply(200, {
              usageLocations: [{
                display_location: 'subsection - unit / block',
                url: 'base/unit_id#block_id',
              }],
            });

          openFileMenu('mOckID1', messages.infoAndTranscriptsTitle.defaultMessage);

          expect(await screen.findByText('subsection - unit / block')).toBeVisible();
          expect(screen.getByText(messages.usageTitle.defaultMessage)).toBeVisible();
        });

        it('should open video info modal and show info tab', async () => {
          await renderWithVideos(RequestStatus.SUCCESSFUL);

          axiosMock.onGet(`${getVideosUrl(courseId)}/mOckID1/usage`).reply(201, { usageLocations: [] });
          openFileMenu('mOckID1', messages.infoAndTranscriptsTitle.defaultMessage);
          expect(await screen.findByText(messages.usageNotInUseMessage.defaultMessage)).toBeVisible();

          expect(screen.getByText(messages.usageTitle.defaultMessage)).toBeVisible();
        });

        it('should open video info modal and show transcript tab', async () => {
          await renderWithVideos(RequestStatus.SUCCESSFUL);

          axiosMock.onGet(`${getVideosUrl(courseId)}/mOckID1/usage`).reply(201, { usageLocations: [] });
          openFileMenu('mOckID1', messages.infoAndTranscriptsTitle.defaultMessage);
          expect(await screen.findByText(messages.usageNotInUseMessage.defaultMessage)).toBeVisible();

          expect(screen.getByText('Transcript (0)')).toBeVisible();
        });

        it('should show transcript error', async () => {
          await renderWithVideos(RequestStatus.SUCCESSFUL);

          axiosMock.onGet(`${getVideosUrl(courseId)}/mOckID3/usage`).reply(201, { usageLocations: [] });
          openFileMenu('mOckID3', messages.infoAndTranscriptsTitle.defaultMessage);

          expect(await screen.findByText('Transcript (1)')).toBeVisible();
        });
      });

      it('download button should download file', async () => {
        await renderWithVideos(RequestStatus.SUCCESSFUL);

        openFileMenu('mOckID1', 'Download');

        await waitFor(() => {
          expect(saveAs).toHaveBeenCalledWith('http://mOckID1.mp4', 'mOckID1.mp4');
        });
        expect(screen.queryByText('Error')).toBeNull();
      });

      it('download button should show an error for a video without a download link', async () => {
        await renderWithVideos(RequestStatus.SUCCESSFUL);

        openFileMenu('mOckID3', 'Download');

        expect(await screen.findByText('Error')).toBeVisible();
        expect(screen.getByText('Cannot find download file for mOckID3.mp4.', { exact: false })).toBeVisible();
      });

      it('delete button should delete file', async () => {
        await renderWithVideos(RequestStatus.SUCCESSFUL);

        axiosMock.onDelete(`${getCourseVideosApiUrl(courseId)}/mOckID1`).reply(204);
        const fileMenuButton = screen.getByTestId('file-menu-dropdown-mOckID1');
        fireEvent.click(within(fileMenuButton).getByLabelText('file-menu-toggle'));
        fireEvent.click(screen.getByTestId('open-delete-confirmation-button'));
        expect(await screen.findByText('Delete mOckID1.mp4')).toBeVisible();

        fireEvent.click(screen.getByText(messages.deleteFileButtonLabel.defaultMessage));
        await waitFor(() => {
          expect(screen.queryByText('Delete mOckID1.mp4')).toBeNull();
        });

        await waitFor(() => {
          expect(screen.queryByTestId('grid-card-mOckID1')).toBeNull();
        });
      });
    });

    describe('api errors', () => {
      it('404 intitial fetch should show error', async () => {
        await renderWithVideos(RequestStatus.FAILED);

        expect(await screen.findByText('Error')).toBeVisible();
        expect(screen.getByText('Failed to load videos', { exact: false })).toBeVisible();
        expect(screen.queryByTestId('files-data-table')).toBeNull();
      });

      it('invalid file size should show error', async () => {
        const errorMessage = 'File download.png exceeds maximum size of 5 GB.';
        await renderWithVideos(RequestStatus.SUCCESSFUL);
        axiosMock.onPost(getCourseVideosApiUrl(courseId)).replyOnce(204, generateNewVideoApiResponse());
        axiosUnauthenticateMock.onPut('http://testing.org').reply(413, { error: errorMessage });
        axiosMock.onGet(getCourseVideosApiUrl(courseId)).reply(200, generateAddVideoApiResponse());

        await addFiles(file);

        expect(await screen.findByText('Upload error')).toBeVisible();
        expect(screen.getByText(errorMessage, { exact: false })).toBeVisible();
      });

      it('404 add file should show error', async () => {
        await renderWithVideos(RequestStatus.SUCCESSFUL);
        axiosMock.onPost(getCourseVideosApiUrl(courseId)).reply(404);
        axiosMock.onGet(getCourseVideosApiUrl(courseId)).reply(200, generateAddVideoApiResponse());

        await addFiles(file);

        expect(await screen.findByText('Upload error')).toBeVisible();
        expect(screen.getByText('Failed to add download.png.', { exact: false })).toBeVisible();

        await waitFor(() => {
          expect(screen.queryByText(videoMessages.videoUploadTrackerModalTitle.defaultMessage)).toBeNull();
        });
        fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
        await waitFor(() => {
          expect(screen.queryByText('Upload error')).toBeNull();
        });
      });

      it('404 add thumbnail should show error', async () => {
        const user = userEvent.setup({ applyAccept: false });
        await renderWithVideos(RequestStatus.SUCCESSFUL);
        axiosMock.onPost(`${getApiBaseUrl()}/video_images/${courseId}/mOckID1`).reply(404);
        const thumbnail = new File(['test'], 'sOMEUrl.jpg', { type: 'image/jpg' });

        await user.upload(getThumbnailInput('mOckID1'), thumbnail);

        expect(await screen.findByText('Error')).toBeVisible();
        expect(screen.getByText('Failed to add thumbnail for video id mOckID1.', { exact: false })).toBeVisible();
      });

      it('rejected thumbnail should show the server error', async () => {
        const user = userEvent.setup({ applyAccept: false });
        await renderWithVideos(RequestStatus.SUCCESSFUL);
        axiosMock.onPost(`${getApiBaseUrl()}/video_images/${courseId}/mOckID1`).reply(400, {
          error: 'This image file type is not supported.',
        });
        const thumbnail = new File(['test'], 'sOMEUrl.jpg', { type: 'image/jpg' });

        await user.upload(getThumbnailInput('mOckID1'), thumbnail);

        expect(await screen.findByText('This image file type is not supported.', { exact: false })).toBeVisible();
      });

      it('brings a dismissed thumbnail error back when a download fails', async () => {
        const user = userEvent.setup({ applyAccept: false });
        await renderWithVideos(RequestStatus.SUCCESSFUL);
        axiosMock.onPost(`${getApiBaseUrl()}/video_images/${courseId}/mOckID1`).reply(404);
        const thumbnail = new File(['test'], 'sOMEUrl.jpg', { type: 'image/jpg' });

        await user.upload(getThumbnailInput('mOckID1'), thumbnail);
        expect(await screen.findByText('Failed to add thumbnail for video id mOckID1.', { exact: false }))
          .toBeVisible();

        fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
        await waitFor(() => {
          expect(screen.queryByText('Failed to add thumbnail for video id mOckID1.', { exact: false })).toBeNull();
        });

        // Thumbnail and download errors share one alert: a failed download has to show it again.
        openFileMenu('mOckID3', 'Download');

        expect(await screen.findByText('Cannot find download file for mOckID3.mp4.', { exact: false }))
          .toBeVisible();
        expect(screen.getByText('Error')).toBeVisible();
      });

      it('hides a thumbnail error once a later download works', async () => {
        const user = userEvent.setup({ applyAccept: false });
        await renderWithVideos(RequestStatus.SUCCESSFUL);
        axiosMock.onPost(`${getApiBaseUrl()}/video_images/${courseId}/mOckID1`).reply(404);
        const thumbnail = new File(['test'], 'sOMEUrl.jpg', { type: 'image/jpg' });

        await user.upload(getThumbnailInput('mOckID1'), thumbnail);
        expect(await screen.findByText('Failed to add thumbnail for video id mOckID1.', { exact: false }))
          .toBeVisible();

        openFileMenu('mOckID1', 'Download');

        await waitFor(() => {
          expect(saveAs).toHaveBeenCalledWith('http://mOckID1.mp4', 'mOckID1.mp4');
        });
        await waitFor(() => {
          expect(screen.queryByText('Failed to add thumbnail for video id mOckID1.', { exact: false })).toBeNull();
        });
        expect(screen.queryByText('Error')).toBeNull();
      });

      it('404 upload file to server should show error', async () => {
        await renderWithVideos(RequestStatus.SUCCESSFUL);
        axiosMock.onPost(getCourseVideosApiUrl(courseId)).reply(204, generateNewVideoApiResponse());
        axiosUnauthenticateMock.onPut('http://testing.org').reply(404);
        axiosMock.onGet(getCourseVideosApiUrl(courseId)).reply(200, generateAddVideoApiResponse());

        await addFiles(file);

        expect(await screen.findByText('Upload error')).toBeVisible();
        expect(screen.getByText('Failed to upload download.png.', { exact: false })).toBeVisible();
        await waitFor(() => {
          expect(getUploadStatusPosts()).toEqual([
            { edxVideoId: 'mOckID4', message: 'Upload failed', status: 'upload_failed' },
          ]);
        });
      });

      it('failing to reload the videos after an upload should show error', async () => {
        await renderWithVideos(RequestStatus.SUCCESSFUL);
        axiosMock.onPost(getCourseVideosApiUrl(courseId)).reply(204, generateNewVideoApiResponse());
        axiosUnauthenticateMock.onPut('http://testing.org').reply(200);
        axiosMock.onGet(getCourseVideosApiUrl(courseId)).reply(500);

        await addFiles(file);

        expect(await screen.findByText('Upload error')).toBeVisible();
        expect(screen.getByText('Failed to load videos', { exact: false })).toBeVisible();
      });

      it('404 delete should show error', async () => {
        await renderWithVideos(RequestStatus.SUCCESSFUL);

        axiosMock.onDelete(`${getCourseVideosApiUrl(courseId)}/mOckID1`).reply(404);
        const videoMenuButton = screen.getByTestId('file-menu-dropdown-mOckID1');
        fireEvent.click(within(videoMenuButton).getByLabelText('file-menu-toggle'));
        fireEvent.click(screen.getByTestId('open-delete-confirmation-button'));
        expect(await screen.findByText('Delete mOckID1.mp4')).toBeVisible();

        fireEvent.click(screen.getByText(messages.deleteFileButtonLabel.defaultMessage));

        expect(await screen.findByText('Error')).toBeVisible();
        expect(screen.getByText('Failed to delete file id mOckID1.', { exact: false })).toBeVisible();
        expect(screen.getByTestId('grid-card-mOckID1')).toBeVisible();

        fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
        await waitFor(() => {
          expect(screen.queryByText('Failed to delete file id mOckID1.', { exact: false })).toBeNull();
        });
      });

      it('404 usage path fetch should show error', async () => {
        await renderWithVideos(RequestStatus.SUCCESSFUL);

        axiosMock.onGet(`${getVideosUrl(courseId)}/mOckID3/usage`).reply(404);
        openFileMenu('mOckID3', messages.infoAndTranscriptsTitle.defaultMessage);

        expect(await screen.findByText('Failed to get usage metrics for mOckID3.mp4.', { exact: false }))
          .toBeVisible();
      });

      it('multiple video files fetch failure should show error', async () => {
        await renderWithVideos(RequestStatus.SUCCESSFUL);

        const selectCardButtons = screen.getAllByTestId('datatable-select-column-checkbox-cell');
        fireEvent.click(selectCardButtons[0]);
        fireEvent.click(selectCardButtons[2]);
        const actionsButton = screen.getByText(messages.actionsButtonLabel.defaultMessage);
        expect(actionsButton).toBeVisible();

        fireEvent.click(actionsButton);
        const downloadButton = screen.getByText(messages.downloadTitle.defaultMessage).closest('a');
        expect(downloadButton).not.toBeNull();
        expect(downloadButton).not.toHaveClass('disabled');

        axiosMock.onPut(`${getVideosUrl(courseId)}/download`).reply(404);
        fireEvent.click(downloadButton!);

        expect(await screen.findByText('Error')).toBeVisible();
        expect(screen.getByText('Failed to download zip file of videos.', { exact: false })).toBeVisible();
      });
    });
  });
});
