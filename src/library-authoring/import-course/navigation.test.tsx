import { getSiteConfig, mergeAppConfig, setSiteConfig } from '@openedx/frontend-base';
import { Helmet } from 'react-helmet';

import app from '@src/app';
import { appId } from '@src/constants';
import routes from '@src/routes';
import { getCourseDetailsApiUrl } from '@src/course-outline/data/api';
import { bulkModulestoreMigrateUrl } from '@src/data/api';
import { mockGetMigrationStatus, mockGetPreviewModulestoreMigration } from '@src/data/api.mocks';
import { mockContentLibrary, mockGetCourseImports, mockGetMigrationInfo } from '@src/library-authoring/data/api.mocks';
import studioHomeMock from '@src/studio-home/__mocks__/studioHomeMock';
import { getStudioHomeApiUrl, getStudioHomeCoursesV2ApiUrl } from '@src/studio-home/data/api';
import {
  initializeMocks,
  renderRoutes,
  screen,
  userEvent,
  waitFor,
} from '@src/testUtils';
// The modules the routes load lazily, loaded up front.
import '@src/library-authoring/LibraryLayout';
import '.';
import './stepper/ImportStepperPage';
import './ImportDetailsPage';

/*
 * The course import pages move from one to another with relative paths (`courses`, `../import/...`). These go through
 * the real route tree, mounted at `/authoring` as in a site, to check that each lands on the page it did on `master`.
 */

jest.mock('@src/Main', () => ({ __esModule: true, default: jest.requireActual('react-router-dom').Outlet }));

jest.mock('@src/search-manager', () => ({
  ...jest.requireActual('@src/search-manager'),
  useGetBlockTypes: jest.fn().mockReturnValue({ isPending: true, data: null }),
  useGetContentHits: jest.fn().mockReturnValue({ isPending: true, data: null }),
}));

mockContentLibrary.applyMock();
mockGetCourseImports.applyMock();
mockGetMigrationInfo.applyMock();
mockGetMigrationStatus.applyMock();
mockGetPreviewModulestoreMigration.applyMock();

const { libraryId } = mockContentLibrary;
const importPath = `/authoring/library/${libraryId}/import`;
const courseId = mockGetPreviewModulestoreMigration.sourceKeyGood;

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];

describe('the course import pages', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
    setSiteConfig({ ...getSiteConfig(), apps: [app] });
    mergeAppConfig(appId, { ENABLE_COURSE_IMPORT_IN_LIBRARY: true });
    axiosMock.onGet(getStudioHomeApiUrl()).reply(200, studioHomeMock);
    axiosMock.onGet(getStudioHomeCoursesV2ApiUrl()).reply(200, {
      count: 1,
      numPages: 1,
      results: {
        courses: [{
          courseKey: courseId,
          displayName: 'Managing Risk in the Information Age',
          lmsLink: '',
          number: '123',
          org: 'HarvardX',
          rerunLink: '',
          run: '2023',
          url: `/course/${courseId}`,
        }],
        inProcessCourseActions: [],
      },
    });
    axiosMock.onGet(getCourseDetailsApiUrl(courseId)).reply(200, {
      courseId,
      title: 'Managing Risk in the Information Age',
      org: 'HarvardX',
    });
  });

  it('goes from the import page to the course list, and back on cancel', async () => {
    const user = userEvent.setup();
    const { router } = renderRoutes(routes, importPath);

    expect(await screen.findByRole('heading', { name: 'Previous Imports' })).toBeInTheDocument();
    expect(screen.getAllByRole('main')).toHaveLength(1);
    await waitFor(() =>
      expect(Helmet.peek().title).toEqual(`${mockContentLibrary.libraryData.title} | ${getSiteConfig().siteName}`)
    );

    await user.click(screen.getByRole('button', { name: 'Import Course' }));
    await waitFor(() => expect(router.state.location.pathname).toEqual(`${importPath}/courses`));
    expect(await screen.findByText('Select Course')).toBeInTheDocument();
    expect(screen.getAllByRole('main')).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(router.state.location.pathname).toEqual(importPath));
    expect(await screen.findByRole('heading', { name: 'Previous Imports' })).toBeInTheDocument();
  });

  it('opens the new import\'s details once the course list starts an import', async () => {
    const user = userEvent.setup();
    axiosMock.onPost(bulkModulestoreMigrateUrl()).reply(200, { uuid: mockGetMigrationStatus.migrationIdInProgress });
    const { router } = renderRoutes(routes, `${importPath}/courses`);

    // Show the course this library imported before, and pick it.
    await user.click(await screen.findByRole('button', { name: 'Filter settings' }));
    await user.click(await screen.findByRole('checkbox', { name: 'Show Previously Imported Courses' }));
    await user.click(await screen.findByRole('button', { name: 'Save' }));
    await user.click((await screen.findAllByRole('radio'))[0]);
    await user.click(screen.getByRole('button', { name: /next step/i }));
    await user.click(await screen.findByRole('button', { name: 'Import Course' }));

    await waitFor(() =>
      expect(router.state.location.pathname).toEqual(
        `${importPath}/${courseId}/${mockGetMigrationStatus.migrationIdInProgress}`,
      )
    );
    expect(await screen.findByText(/is being imported/)).toBeInTheDocument();
    expect(screen.getAllByRole('main')).toHaveLength(1);
  });

  it('opens the new import\'s details when a failed import is tried again', async () => {
    const user = userEvent.setup();
    axiosMock.onPost(bulkModulestoreMigrateUrl()).reply(200, { uuid: mockGetMigrationStatus.migrationIdInProgress });
    const { router } = renderRoutes(routes, `${importPath}/${courseId}/${mockGetMigrationStatus.migrationIdFailed}`);

    const retry = await screen.findByRole('button', { name: 'Re-try Import' });
    expect(screen.getAllByRole('main')).toHaveLength(1);
    await waitFor(() =>
      expect(Helmet.peek().title).toEqual(
        `${mockContentLibrary.libraryData.title} | Import Failed | ${getSiteConfig().siteName}`,
      )
    );

    await user.click(retry);
    // The details page starts the new import of the course the failed one was for, and shows it.
    const { source } = mockGetMigrationStatus.migrationStatusFailedData.parameters[0];
    await waitFor(() =>
      expect(router.state.location.pathname).toEqual(
        `${importPath}/${source}/${mockGetMigrationStatus.migrationIdInProgress}`,
      )
    );
  });
});
