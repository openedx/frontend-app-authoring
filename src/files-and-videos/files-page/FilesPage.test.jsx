import { getSiteConfig } from '@openedx/frontend-base';
import userEvent from '@testing-library/user-event';
import ReactDOM from 'react-dom';
import { Helmet } from 'react-helmet';
import { saveAs } from 'file-saver';

import {
  render,
  fireEvent,
  screen,
  waitFor,
  within,
  initializeMocks,
} from '@src/testUtils';
import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import { useCourseUserPermissions } from '@src/authz/hooks';
import { RequestStatus } from '@src/data/constants';
import FilesPage from './FilesPage';
import {
  generateFetchAssetApiResponse,
  generateEmptyApiResponse,
  generateNewAssetApiResponse,
  getStatusValue,
  courseId,
  generateNextPageResponse,
} from './factories/mockApiResponses';

import { getAssetsUrl } from './data/api';
import messages from '@src/files-and-videos/generic/messages';
import filesPageMessages from './messages';

let axiosMock;
let file;
ReactDOM.createPortal = jest.fn(node => node);
jest.mock('file-saver');

jest.mock('@src/authz/hooks', () => ({
  useCourseUserPermissions: jest.fn().mockReturnValue({
    isLoading: false,
    canViewFiles: true,
    canEditFiles: true,
    canDeleteFiles: true,
    canCreateFiles: true,
  }),
}));

const firstPageUrl = () => `${getAssetsUrl(courseId)}?page=0`;
const nextPageUrl = () => `${getAssetsUrl(courseId)}?page=1`;

const renderComponent = () =>
  render(
    <CourseAuthoringProvider courseId={courseId}>
      <FilesPage />,
    </CourseAuthoringProvider>,
    {
      path: '/course/:courseId/*',
      routerProps: {
        initialEntries: [`/course/${courseId}/videos`],
      },
      params: { courseId },
    },
  );

/** Renders the page with the default list of files, and waits for it to load. */
const renderWithAssets = async (status, skipNextPageFetch) => {
  axiosMock.onGet(firstPageUrl()).reply(getStatusValue(status), generateFetchAssetApiResponse());
  if (!skipNextPageFetch) {
    axiosMock.onGet(nextPageUrl()).reply(getStatusValue(status), generateNextPageResponse());
  }
  renderComponent();
  if (status === RequestStatus.DENIED) {
    await screen.findByTestId('under-construction-placeholder');
  } else if (status === RequestStatus.FAILED) {
    await screen.findByText('Failed to load all files.');
  } else if (skipNextPageFetch) {
    await screen.findByText('Failed to load remaining files.');
  } else {
    // The second page is in once its file shows up.
    await screen.findAllByTestId('grid-card-mOckID6-3');
  }
};

const renderWithNoAssets = async () => {
  axiosMock.onGet(firstPageUrl()).reply(200, generateEmptyApiResponse());
  renderComponent();
  await screen.findByText('Files');
  await waitFor(() => {
    expect(screen.queryByRole('status')).toBeNull();
  });
};

const openFileMenu = (id) => {
  const [assetMenuButton] = screen.getAllByTestId(`file-menu-dropdown-${id}`);
  fireEvent.click(within(assetMenuButton).getByLabelText('file-menu-toggle'));
};

const uploadFile = async (fileToUpload) => {
  const addFilesButton = screen.getByLabelText(messages.fileInputAriaLabel.defaultMessage);
  // Not `user.upload()`: the file input reads its files with `Object.values()`, which does not give
  // just the files for the `FileList` that user-event builds.
  fireEvent.change(addFilesButton, { target: { files: [fileToUpload] } });
};

describe('FilesAndUploads', () => {
  describe('empty state', () => {
    beforeEach(() => {
      const mocks = initializeMocks();
      axiosMock = mocks.axiosMock;
      file = new File(['(⌐□_□)'], 'download.png', { type: 'image/png' });
    });

    it('should return placeholder component', async () => {
      await renderWithAssets(RequestStatus.DENIED);

      expect(screen.getByTestId('under-construction-placeholder')).toBeVisible();
      expect(screen.getAllByRole('main')).toHaveLength(1);
    });

    it('sets the page title through Helmet', async () => {
      await renderWithNoAssets();

      await waitFor(() => {
        expect(Helmet.peek().title).toContain(`${filesPageMessages.heading.defaultMessage} | `);
      });
      expect(Helmet.peek().title).toContain(` | ${getSiteConfig().siteName}`);
    });

    it('should have Files title', async () => {
      await renderWithNoAssets();

      expect(screen.getByText('Files')).toBeVisible();
      expect(screen.getAllByRole('main')).toHaveLength(1);
    });

    it('should render dropzone', async () => {
      await renderWithNoAssets();

      expect(screen.getByTestId('files-dropzone')).toBeVisible();

      expect(screen.queryByTestId('files-data-table')).toBeNull();
    });

    it('should upload a single file', async () => {
      await renderWithNoAssets();
      axiosMock.onGet(`${getAssetsUrl(courseId)}?display_name=download.png&page_size=1`).reply(200, { assets: [] });
      axiosMock.onPost(getAssetsUrl(courseId)).reply(204, generateNewAssetApiResponse());

      await uploadFile(file);

      expect(await screen.findByTestId('files-data-table')).toBeVisible();
      expect(screen.queryByTestId('files-dropzone')).toBeNull();
    });
  });

  describe('valid assets', () => {
    beforeEach(() => {
      const mocks = initializeMocks();
      axiosMock = mocks.axiosMock;
      file = new File(['(⌐□_□)'], 'download.png', { type: 'image/png' });
      global.localStorage.clear();
      global.localStorage.setItem('filesCurrentView', 'card');
    });

    afterEach(() => {
      saveAs.mockClear();
    });

    it('fetches the files again every time the page is opened', async () => {
      axiosMock.onGet(firstPageUrl()).reply(200, generateFetchAssetApiResponse());
      axiosMock.onGet(nextPageUrl()).reply(200, generateNextPageResponse());
      const { unmount } = renderComponent();
      await screen.findAllByTestId('grid-card-mOckID6-3');
      unmount();

      renderComponent();
      await waitFor(() => {
        expect(axiosMock.history.get.filter(({ url }) => url === firstPageUrl())).toHaveLength(2);
      });
    });

    describe('table view', () => {
      it('should render table with gallery card', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);

        expect(screen.getByTestId('files-data-table')).toBeVisible();

        expect(screen.getAllByTestId('grid-card-mOckID1')[0]).toBeVisible();
      });

      it('should switch table to list view', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);
        expect(screen.getByTestId('files-data-table')).toBeVisible();

        expect(screen.getAllByTestId('grid-card-mOckID1')[0]).toBeVisible();

        expect(screen.queryByRole('table')).toBeNull();

        const listButton = screen.getByLabelText('List');
        fireEvent.click(listButton);
        expect(screen.queryByTestId('grid-card-mOckID1')).toBeNull();

        expect(screen.getByRole('table')).toBeVisible();
      });
    });

    describe('table actions', () => {
      describe('upload a single file', () => {
        it('should upload without duplication modal', async () => {
          await renderWithAssets(RequestStatus.SUCCESSFUL);
          axiosMock.onGet(`${getAssetsUrl(courseId)}?display_name=download.png&page_size=1`).reply(200, { assets: [] });
          axiosMock.onPost(getAssetsUrl(courseId)).reply(200, generateNewAssetApiResponse());

          await uploadFile(file);

          // The new file goes at the top of the list.
          await waitFor(() => {
            expect(screen.getAllByTestId(/^grid-card-/)[0]).toHaveAttribute('data-testid', 'grid-card-mOckID2');
          });
          expect(screen.queryByText(filesPageMessages.overwriteConfirmMessage.defaultMessage)).toBeNull();
        });

        it('should show duplicate file modal', async () => {
          file = new File(['(⌐□_□)'], 'mOckID6', { type: 'image/png' });

          await renderWithAssets(RequestStatus.SUCCESSFUL);
          axiosMock.onGet(
            `${getAssetsUrl(courseId)}?display_name=mOckID6&page_size=1`,
          ).reply(200, { assets: [{ display_name: 'mOckID6' }] });

          await uploadFile(file);

          expect(await screen.findByText(filesPageMessages.overwriteConfirmMessage.defaultMessage)).toBeVisible();
          expect(axiosMock.history.post).toHaveLength(0);
        });

        it('should overwrite duplicate file', async () => {
          file = new File(['(⌐□_□)'], 'mOckID6', { type: 'image/png' });

          await renderWithAssets(RequestStatus.SUCCESSFUL);
          axiosMock.onGet(
            `${getAssetsUrl(courseId)}?display_name=mOckID6&page_size=1`,
          ).reply(200, { assets: [{ display_name: 'mOckID6' }] });
          const { asset: newDefaultAssetResponse } = generateNewAssetApiResponse();
          axiosMock.onPost(getAssetsUrl(courseId)).reply(200, {
            asset: {
              ...newDefaultAssetResponse,
              id: 'mOckID6',
            },
          });
          const cardCount = screen.getAllByTestId(/^grid-card-/).length;

          await uploadFile(file);

          const overwriteButton = await screen.findByText(filesPageMessages.confirmOverwriteButtonLabel.defaultMessage);
          fireEvent.click(overwriteButton);

          expect(screen.queryByText(filesPageMessages.overwriteConfirmMessage.defaultMessage)).toBeNull();
          // The new version takes the place of the old one.
          await waitFor(() => {
            expect(within(screen.getByTestId('grid-card-mOckID6')).getByText('download.png')).toBeInTheDocument();
          });
          expect(screen.getAllByTestId(/^grid-card-/)).toHaveLength(cardCount);
        });

        it('should keep original file', async () => {
          file = new File(['(⌐□_□)'], 'mOckID6', { type: 'image/png' });

          await renderWithAssets(RequestStatus.SUCCESSFUL);
          axiosMock.onGet(
            `${getAssetsUrl(courseId)}?display_name=mOckID6&page_size=1`,
          ).reply(200, { assets: [{ display_name: 'mOckID6' }] });

          await uploadFile(file);

          const cancelButton = await screen.findByText(filesPageMessages.cancelOverwriteButtonLabel.defaultMessage);
          fireEvent.click(cancelButton);

          expect(screen.queryByText(filesPageMessages.overwriteConfirmMessage.defaultMessage)).toBeNull();
          expect(axiosMock.history.post).toHaveLength(0);
          expect(within(screen.getByTestId('grid-card-mOckID6')).getByText('mOckID6')).toBeInTheDocument();
        });
      });

      it('should have disabled action buttons', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);

        const actionsButton = screen.getByText(messages.actionsButtonLabel.defaultMessage);
        fireEvent.click(actionsButton);
        expect(screen.getByText(messages.downloadTitle.defaultMessage).closest('a')).toHaveClass('disabled');

        expect(screen.getByText(messages.deleteTitle.defaultMessage).closest('a')).toHaveClass('disabled');
      });

      it('delete button should be enabled and delete selected file', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);

        const [selectCardButton] = await screen.findAllByTestId('datatable-select-column-checkbox-cell');
        fireEvent.click(selectCardButton);

        const actionsButton = screen.getByText(messages.actionsButtonLabel.defaultMessage);
        expect(actionsButton).toBeVisible();
        fireEvent.click(actionsButton);

        const deleteButton = screen.getByText(messages.deleteTitle.defaultMessage).closest('a');
        expect(deleteButton).not.toHaveClass('disabled');

        axiosMock.onDelete(`${getAssetsUrl(courseId)}mOckID1`).reply(204);

        fireEvent.click(deleteButton);
        expect(screen.getByText('Delete mOckID1')).toBeVisible();
        fireEvent.click(deleteButton);

        // Wait for the delete confirmation button to appear
        const confirmDeleteButton = await screen.findByRole('button', {
          name: messages.deleteFileButtonLabel.defaultMessage,
        });
        fireEvent.click(confirmDeleteButton);

        expect(screen.queryByText('Delete mOckID1')).toBeNull();

        await waitFor(() => {
          expect(screen.queryByTestId('grid-card-mOckID1')).toBeNull();
        });
        expect(axiosMock.history.delete).toHaveLength(1);
      });

      it('download button should be enabled and download single selected file', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);
        const selectCardButton = screen.getAllByTestId('datatable-select-column-checkbox-cell')[0];
        fireEvent.click(selectCardButton);
        const actionsButton = screen.getByText(messages.actionsButtonLabel.defaultMessage);
        expect(actionsButton).toBeVisible();

        fireEvent.click(actionsButton);
        const downloadButton = screen.getByText(messages.downloadTitle.defaultMessage).closest('a');
        expect(downloadButton).not.toHaveClass('disabled');

        fireEvent.click(downloadButton);
        await waitFor(() => {
          expect(saveAs).toHaveBeenCalled();
        });
      });

      it('download button should be enabled and download multiple selected files', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);
        const selectCardButtons = screen.getAllByTestId('datatable-select-column-checkbox-cell');
        fireEvent.click(selectCardButtons[0]);
        fireEvent.click(selectCardButtons[1]);
        const actionsButton = screen.getByText(messages.actionsButtonLabel.defaultMessage);
        expect(actionsButton).toBeVisible();

        fireEvent.click(actionsButton);
        const mockResponseData = { ok: true, blob: () => 'Data' };
        const mockFetchResponse = Promise.resolve(mockResponseData);
        const downloadButton = screen.getByText(messages.downloadTitle.defaultMessage).closest('a');
        expect(downloadButton).not.toHaveClass('disabled');

        global.fetch = jest.fn().mockImplementation(() => mockFetchResponse);
        fireEvent.click(downloadButton);
        await waitFor(() => {
          expect(global.fetch).toHaveBeenCalledTimes(2);
        });
      });

      it('sort button should be enabled and sort files by name', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);
        const sortsButton = screen.getByText(messages.sortButtonLabel.defaultMessage);
        expect(sortsButton).toBeVisible();

        fireEvent.click(sortsButton);
        await waitFor(() => {
          expect(screen.getByText(messages.sortModalTitleLabel.defaultMessage)).toBeVisible();
        });

        const sortNameAscendingButton = screen.getByText(messages.sortByNameAscending.defaultMessage);
        fireEvent.click(sortNameAscendingButton);

        fireEvent.click(screen.getByText(messages.applySortButton.defaultMessage));
        await waitFor(() => {
          expect(screen.queryByText(messages.sortModalTitleLabel.defaultMessage)).toBeNull();
        });
        expect(screen.getAllByTestId(/^grid-card-/)[0]).toHaveAttribute('data-testid', 'grid-card-mOckID1');
      });

      it('sort button should be enabled and sort files by file size', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);
        const sortsButton = screen.getByText(messages.sortButtonLabel.defaultMessage);
        expect(sortsButton).toBeVisible();

        fireEvent.click(sortsButton);
        await waitFor(() => {
          expect(screen.getByText(messages.sortModalTitleLabel.defaultMessage)).toBeVisible();
        });

        const sortBySizeDescendingButton = screen.getByText(messages.sortBySizeDescending.defaultMessage);
        fireEvent.click(sortBySizeDescendingButton);

        fireEvent.click(screen.getByText(messages.applySortButton.defaultMessage));
        await waitFor(() => {
          expect(screen.queryByText(messages.sortModalTitleLabel.defaultMessage)).toBeNull();
        });
      });

      it('keeps a file uploaded after sorting at the top', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);
        fireEvent.click(screen.getByText(messages.sortButtonLabel.defaultMessage));
        fireEvent.click(await screen.findByText(messages.sortByNameDescending.defaultMessage));
        fireEvent.click(screen.getByText(messages.applySortButton.defaultMessage));
        await waitFor(() => {
          expect(screen.getAllByTestId(/^grid-card-/)[0]).toHaveAttribute('data-testid', 'grid-card-mOckID6-3');
        });

        axiosMock.onGet(`${getAssetsUrl(courseId)}?display_name=download.png&page_size=1`).reply(200, { assets: [] });
        axiosMock.onPost(getAssetsUrl(courseId)).reply(200, generateNewAssetApiResponse());
        await uploadFile(file);

        await waitFor(() => {
          expect(screen.getAllByTestId(/^grid-card-/)[0]).toHaveAttribute('data-testid', 'grid-card-mOckID2');
        });
        expect(screen.getAllByTestId(/^grid-card-/)[1]).toHaveAttribute('data-testid', 'grid-card-mOckID6-3');
      });

      it('puts the files of a page still loading when sorting after the sorted ones', async () => {
        let releaseNextPage;
        const nextPage = new Promise(resolve => {
          releaseNextPage = resolve;
        });
        axiosMock.onGet(firstPageUrl()).reply(200, generateFetchAssetApiResponse());
        axiosMock.onGet(nextPageUrl()).reply(() => nextPage);
        renderComponent();
        await screen.findAllByTestId('grid-card-mOckID1');

        fireEvent.click(screen.getByText(messages.sortButtonLabel.defaultMessage));
        fireEvent.click(await screen.findByText(messages.sortByNameDescending.defaultMessage));
        fireEvent.click(screen.getByText(messages.applySortButton.defaultMessage));
        await waitFor(() => {
          expect(screen.queryByText(messages.sortModalTitleLabel.defaultMessage)).toBeNull();
        });

        releaseNextPage([200, generateNextPageResponse()]);
        await screen.findAllByTestId('grid-card-mOckID6-3');
        const cards = screen.getAllByTestId(/^grid-card-/);
        expect(cards[cards.length - 1]).toHaveAttribute('data-testid', 'grid-card-mOckID6-3');
      });
    });

    describe('card menu actions', () => {
      it('should open asset info', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);

        axiosMock.onGet(`${getAssetsUrl(courseId)}mOckID1/usage`)
          .reply(201, {
            usage_locations: {
              mOckID1: [{
                display_location: 'subsection - unit / block',
                url: 'base/unit_id#block_id',
              }],
            },
          });
        openFileMenu('mOckID1');
        fireEvent.click(screen.getByText('Info'));

        await waitFor(() => {
          expect(screen.getAllByLabelText('mOckID1')[0]).toBeVisible();
        });

        expect(await screen.findByText('subsection - unit / block')).toBeVisible();
      });

      it('links a usage in a unit to the unit page, in a new tab', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);
        const unitKey = 'block-v1:edX+DemoX+Demo_Course+type@vertical+block@unit1';
        const blockKey = 'block-v1:edX+DemoX+Demo_Course+type@html+block@html1';
        axiosMock.onGet(`${getAssetsUrl(courseId)}mOckID1/usage`).reply(200, {
          usage_locations: {
            mOckID1: [{ display_location: 'subsection - unit / block', url: `/container/${unitKey}#${blockKey}` }],
          },
        });

        openFileMenu('mOckID1');
        fireEvent.click(screen.getByText('Info'));

        const link = (await screen.findByText('subsection - unit / block')).closest('a');
        expect(link).toHaveAttribute('href', `/course/${courseId}/container/${unitKey}#${blockKey}`);
        expect(link).toHaveAttribute('target', '_blank');
      });

      it('asks for the usage paths again every time the asset info is opened', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);
        const usageUrl = `${getAssetsUrl(courseId)}mOckID1/usage`;
        axiosMock.onGet(usageUrl).reply(200, { usage_locations: { mOckID1: [] } });

        openFileMenu('mOckID1');
        fireEvent.click(screen.getByText('Info'));
        expect(await screen.findByText(messages.usageNotInUseMessage.defaultMessage)).toBeVisible();
        fireEvent.click(screen.getByLabelText('Close'));

        openFileMenu('mOckID1');
        fireEvent.click(screen.getByText('Info'));
        await waitFor(() => {
          expect(axiosMock.history.get.filter(({ url }) => url === usageUrl)).toHaveLength(2);
        });
      });

      it('keeps the usage of a file after the info of another file is opened', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);
        // The list response has no usage, so every file starts out inactive.
        axiosMock.onGet(`${getAssetsUrl(courseId)}mOckID1/usage`).reply(200, {
          usage_locations: {
            mOckID1: [{ display_location: 'subsection - unit / block', url: 'base/unit_id#block_id' }],
          },
        });
        axiosMock.onGet(`${getAssetsUrl(courseId)}mOckID3/usage`).reply(200, { usage_locations: { mOckID3: [] } });

        openFileMenu('mOckID1');
        fireEvent.click(screen.getByText('Info'));
        expect(await screen.findByText('subsection - unit / block')).toBeVisible();
        fireEvent.click(screen.getByLabelText('Close'));

        openFileMenu('mOckID3');
        fireEvent.click(screen.getByText('Info'));
        expect(await screen.findByText(messages.usageNotInUseMessage.defaultMessage)).toBeVisible();
        fireEvent.click(screen.getByLabelText('Close'));

        fireEvent.click(screen.getByText(messages.sortButtonLabel.defaultMessage));
        const sortAndFilterModal = await screen.findByRole('dialog', { name: 'Sort and Filter' });
        fireEvent.click(within(sortAndFilterModal).getByText(filesPageMessages.activeCheckboxLabel.defaultMessage));
        fireEvent.click(screen.getByText(messages.applySortButton.defaultMessage));

        await waitFor(() => {
          expect(screen.getAllByTestId(/^grid-card-/).map(card => card.getAttribute('data-testid')))
            .toEqual(['grid-card-mOckID1']);
        });
      });

      it('should open asset info and handle lock checkbox', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);

        axiosMock.onPut(`${getAssetsUrl(courseId)}mOckID1`).reply(201, { locked: false });
        axiosMock.onGet(`${getAssetsUrl(courseId)}mOckID1/usage`).reply(201, { usage_locations: { mOckID1: [] } });
        openFileMenu('mOckID1');
        fireEvent.click(screen.getByText('Info'));
        await waitFor(() => {
          expect(screen.getAllByLabelText('mOckID1')[0]).toBeVisible();
        });
        expect(await screen.findByText(messages.usageNotInUseMessage.defaultMessage)).toBeVisible();

        fireEvent.click(screen.getByLabelText('Checkbox'));
        await waitFor(() => {
          expect(axiosMock.history.put).toHaveLength(1);
        });
        expect(JSON.parse(axiosMock.history.put[0].data)).toEqual({ locked: false });
        expect(screen.queryByText('Error')).toBeNull();
      });

      it('should unlock asset', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);

        axiosMock.onPut(`${getAssetsUrl(courseId)}mOckID1`).reply(201, { locked: false });
        openFileMenu('mOckID1');
        fireEvent.click(screen.getByText('Unlock'));

        await waitFor(() => {
          expect(axiosMock.history.put).toHaveLength(1);
        });
        openFileMenu('mOckID1');
        expect(await screen.findByText('Lock')).toBeInTheDocument();
      });

      it('should lock asset', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);

        axiosMock.onPut(`${getAssetsUrl(courseId)}mOckID3`).reply(201, { locked: true });
        openFileMenu('mOckID3');
        fireEvent.click(screen.getByText('Lock'));

        await waitFor(() => {
          expect(axiosMock.history.put).toHaveLength(1);
        });
        openFileMenu('mOckID3');
        expect(await screen.findByText('Unlock')).toBeInTheDocument();
      });

      it('download button should download file', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);

        openFileMenu('mOckID1');
        fireEvent.click(screen.getByText('Download'));
        await waitFor(() => {
          expect(saveAs).toHaveBeenCalled();
        });
      });

      it('delete button should delete file', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);

        axiosMock.onDelete(`${getAssetsUrl(courseId)}mOckID1`).reply(204);
        openFileMenu('mOckID1');
        const confirmDelete = screen.getByTestId('open-delete-confirmation-button');
        fireEvent.click(confirmDelete);
        await waitFor(() => {
          expect(screen.getByText('Delete mOckID1')).toBeVisible();
        });

        fireEvent.click(screen.getByText(messages.deleteFileButtonLabel.defaultMessage));
        await waitFor(() => {
          expect(screen.queryByText('Delete mOckID1')).toBeNull();
        });

        await waitFor(() => {
          expect(screen.queryByTestId('grid-card-mOckID1')).toBeNull();
        });
      });
    });

    describe('api errors', () => {
      it('404 intitial fetch should show error', async () => {
        await renderWithAssets(RequestStatus.FAILED);

        expect(screen.getByText('Error')).toBeVisible();
        expect(screen.getByText('Failed to load all files.')).toBeVisible();
        expect(screen.queryByTestId('files-data-table')).toBeNull();
      });

      it('404 next page fetch should show error', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL, true);

        expect(screen.getByText('Error')).toBeVisible();
        expect(screen.getByText('Failed to load remaining files.')).toBeVisible();
        // The files of the first page are still there.
        expect(screen.getAllByTestId('grid-card-mOckID1')[0]).toBeVisible();
      });

      it('invalid file size should show error', async () => {
        const errorMessage = 'File download.png exceeds maximum size of 20 MB.';
        await renderWithAssets(RequestStatus.SUCCESSFUL);
        axiosMock.onGet(`${getAssetsUrl(courseId)}?display_name=download.png&page_size=1`).reply(200, { assets: [] });
        axiosMock.onPost(getAssetsUrl(courseId)).reply(413, { error: errorMessage });

        await uploadFile(file);

        expect(await screen.findByText('Upload error')).toBeVisible();
        expect(screen.getByText(errorMessage, { exact: false })).toBeVisible();
      });

      it('404 validation should show error', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);
        axiosMock.onGet(`${getAssetsUrl(courseId)}?display_name=download.png&page_size=1`).reply(404);

        await uploadFile(file);

        expect(await screen.findByText('Upload error')).toBeVisible();
        expect(screen.getByText('Failed to validate download.png.', { exact: false })).toBeVisible();
        expect(axiosMock.history.post).toHaveLength(0);
      });

      it('404 upload should show error', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);
        axiosMock.onGet(`${getAssetsUrl(courseId)}?display_name=download.png&page_size=1`).reply(200, { assets: [] });
        axiosMock.onPost(getAssetsUrl(courseId)).reply(404);

        await uploadFile(file);

        expect(await screen.findByText('Upload error')).toBeVisible();
        expect(screen.getByText('Failed to add download.png.', { exact: false })).toBeVisible();
      });

      it('404 delete should show error', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);

        axiosMock.onDelete(`${getAssetsUrl(courseId)}mOckID3`).reply(404);
        openFileMenu('mOckID3');
        const confirmDelete = screen.getByTestId('open-delete-confirmation-button');
        fireEvent.click(confirmDelete);
        await waitFor(() => {
          expect(screen.getByText('Delete mOckID3')).toBeVisible();
        });

        fireEvent.click(screen.getByText(messages.deleteFileButtonLabel.defaultMessage));
        await waitFor(() => {
          expect(screen.queryByText('Delete mOckID3')).toBeNull();
        });

        expect(await screen.findByText('Failed to delete file id mOckID3.', { exact: false })).toBeVisible();
        expect(screen.getByText('Error')).toBeVisible();
        expect(screen.getAllByTestId('grid-card-mOckID3')[0]).toBeVisible();

        fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
        await waitFor(() => {
          expect(screen.queryByText('Failed to delete file id mOckID3.', { exact: false })).toBeNull();
        });
      });

      it('404 usage path fetch should show error', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);

        axiosMock.onGet(`${getAssetsUrl(courseId)}mOckID3/usage`).reply(404);
        openFileMenu('mOckID3');
        fireEvent.click(screen.getByText('Info'));

        expect(await screen.findByText('Failed to get usage metrics for mOckID3.', { exact: false })).toBeVisible();
      });

      it('404 lock update should show error', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);

        axiosMock.onPut(`${getAssetsUrl(courseId)}mOckID3`).reply(404);
        openFileMenu('mOckID3');
        fireEvent.click(screen.getByText('Lock'));

        expect(await screen.findByText('Failed to lock file id mOckID3.', { exact: false })).toBeVisible();
        expect(screen.getByText('Error')).toBeVisible();
      });

      it('multiple asset file fetch failure should show error', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);
        const selectCardButtons = screen.getAllByTestId('datatable-select-column-checkbox-cell');
        fireEvent.click(selectCardButtons[0]);
        fireEvent.click(selectCardButtons[1]);
        const actionsButton = screen.getByText(messages.actionsButtonLabel.defaultMessage);
        expect(actionsButton).toBeVisible();

        fireEvent.click(actionsButton);
        const mockResponseData = { ok: false };
        const mockFetchResponse = Promise.resolve(mockResponseData);
        const downloadButton = screen.getByText(messages.downloadTitle.defaultMessage).closest('a');
        expect(downloadButton).not.toHaveClass('disabled');

        global.fetch = jest.fn().mockImplementation(() => mockFetchResponse);
        fireEvent.click(downloadButton);
        await waitFor(() => {
          expect(fetch).toHaveBeenCalledTimes(2);
        });

        expect(await screen.findByText('Error')).toBeVisible();
        expect(screen.getAllByText(/Failed to download/)).toHaveLength(2);
      });

      it('brings a dismissed lock error back when a download fails', async () => {
        await renderWithAssets(RequestStatus.SUCCESSFUL);
        axiosMock.onPut(`${getAssetsUrl(courseId)}mOckID3`).reply(404);
        openFileMenu('mOckID3');
        fireEvent.click(screen.getByText('Lock'));
        expect(await screen.findByText('Failed to lock file id mOckID3.', { exact: false })).toBeVisible();

        fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
        await waitFor(() => {
          expect(screen.queryByText('Failed to lock file id mOckID3.', { exact: false })).toBeNull();
        });

        // Lock and download errors share one alert: a failed download has to show it again.
        const selectCardButtons = screen.getAllByTestId('datatable-select-column-checkbox-cell');
        fireEvent.click(selectCardButtons[0]);
        fireEvent.click(selectCardButtons[1]);
        fireEvent.click(screen.getByText(messages.actionsButtonLabel.defaultMessage));
        global.fetch = jest.fn().mockImplementation(() => Promise.resolve({ ok: false }));
        fireEvent.click(screen.getByText(messages.downloadTitle.defaultMessage).closest('a'));

        expect(await screen.findAllByText(/Failed to download/)).toHaveLength(2);
        expect(screen.getByText('Error')).toBeVisible();
      });
    });
  });

  describe('permissions', () => {
    beforeEach(() => {
      const mocks = initializeMocks();
      axiosMock = mocks.axiosMock;
      file = new File(['(⌐□_□)'], 'download.png', { type: 'image/png' });
      global.localStorage.clear();
      global.localStorage.setItem('filesCurrentView', 'card');
    });
    it('should render loading spinner when permissions are loading', async () => {
      useCourseUserPermissions.mockReturnValue({
        isLoading: true,
        canViewFiles: false,
        canEditFiles: false,
        canDeleteFiles: false,
        canCreateFiles: false,
      });
      renderComponent();
      expect(screen.getByRole('status')).toBeInTheDocument();
      expect(screen.queryByTestId('files-dropzone')).not.toBeInTheDocument();
      expect(screen.getAllByRole('main')).toHaveLength(1);
    });

    it('should render permission alert when the user is not authorized to view files', async () => {
      useCourseUserPermissions.mockReturnValue({
        isLoading: false,
        canViewFiles: false,
        canEditFiles: true,
        canDeleteFiles: true,
        canCreateFiles: true,
      });
      axiosMock.onGet(firstPageUrl()).reply(200, generateFetchAssetApiResponse());
      renderComponent();
      expect(await screen.findByText(/You are not authorized to view this page/)).toBeInTheDocument();
      expect(screen.getAllByRole('main')).toHaveLength(1);
    });

    it('should not render dropzone when is not authorized to create files', async () => {
      useCourseUserPermissions.mockReturnValue({
        isLoading: false,
        canViewFiles: true,
        canEditFiles: true,
        canDeleteFiles: true,
        canCreateFiles: false,
      });
      await renderWithNoAssets();

      expect(screen.queryByTestId('files-dropzone')).toBeNull();
    });

    it('should render dropzone when is authorized to create files', async () => {
      useCourseUserPermissions.mockReturnValue({
        isLoading: false,
        canViewFiles: true,
        canEditFiles: true,
        canDeleteFiles: true,
        canCreateFiles: true,
      });
      await renderWithNoAssets();

      expect(await screen.findByTestId('files-dropzone')).toBeInTheDocument();
    });

    it('should not render delete item when is not authorized to delete files', async () => {
      const user = userEvent.setup();
      useCourseUserPermissions.mockReturnValue({
        isLoading: false,
        canViewFiles: true,
        canEditFiles: true,
        canDeleteFiles: false,
        canCreateFiles: true,
      });
      await renderWithAssets(RequestStatus.SUCCESSFUL);

      const actionsButton = screen.getByText(messages.actionsButtonLabel.defaultMessage);
      await user.click(actionsButton);

      expect(screen.queryByText(messages.deleteTitle.defaultMessage)).toBeNull();
    });

    it('should render delete item when is authorized to delete files', async () => {
      const user = userEvent.setup();
      useCourseUserPermissions.mockReturnValue({
        isLoading: false,
        canViewFiles: true,
        canEditFiles: true,
        canDeleteFiles: true,
        canCreateFiles: true,
      });
      await renderWithAssets(RequestStatus.SUCCESSFUL);

      const actionsButton = screen.getByText(messages.actionsButtonLabel.defaultMessage);
      await user.click(actionsButton);

      expect(screen.queryByText(messages.deleteTitle.defaultMessage)).toBeInTheDocument();
    });

    it('should not render actions dropdown nor row selection when is only authorized to view files', async () => {
      useCourseUserPermissions.mockReturnValue({
        isLoading: false,
        canViewFiles: true,
        canEditFiles: false,
        canDeleteFiles: false,
        canCreateFiles: false,
      });
      await renderWithAssets(RequestStatus.SUCCESSFUL);

      expect(screen.queryByText(messages.actionsButtonLabel.defaultMessage)).toBeNull();
      expect(screen.queryAllByTestId('datatable-select-column-checkbox-cell')).toHaveLength(0);
    });

    it('should render row selection when is authorized to edit or delete files', async () => {
      useCourseUserPermissions.mockReturnValue({
        isLoading: false,
        canViewFiles: true,
        canEditFiles: false,
        canDeleteFiles: true,
        canCreateFiles: false,
      });
      await renderWithAssets(RequestStatus.SUCCESSFUL);

      expect(screen.getByText(messages.actionsButtonLabel.defaultMessage)).toBeInTheDocument();
      expect(screen.getAllByTestId('datatable-select-column-checkbox-cell').length).toBeGreaterThan(0);
    });
  });
});
