import { getSiteConfig } from '@openedx/frontend-base';
import { Helmet } from 'react-helmet';

import { getCertificatesApiUrl } from '@src/certificates/data/api';
import { certificatesDataMock } from '@src/certificates/__mocks__';
import certificatesMessages from '@src/certificates/messages';
import { buildTestOutline } from '@src/course-outline/__mocks__';
import { getCourseOutlineIndexApiUrl } from '@src/course-outline/data/api';
import outlineMessages from '@src/course-outline/messages';
import { courseSectionVerticalMock, courseVerticalChildrenMock } from '@src/course-unit/__mocks__';
import { getCourseSectionVerticalApiUrl, getCourseVerticalChildrenApiUrl } from '@src/course-unit/data/api';
import { getCourseDetailsUrl } from '@src/data/api';
import { mockWaffleFlags } from '@src/data/apiHooks.mock';
import exportMessages from '@src/export-page/messages';
import importMessages from '@src/import-page/messages';
import { initializeMocks, renderRoutes, screen, waitFor } from '@src/testUtils';

import CertificatesPage from './CertificatesPage';
import CourseLayout from './CourseLayout';
import CourseOutlinePage from './CourseOutlinePage';
import CourseUnitPage from './CourseUnitPage';
import ExportPage from './ExportPage';
import ImportPage from './ImportPage';

// Each page wrapper, under the course layout as `src/routes.tsx` puts them, with the course's data from mocked APIs.

const courseId = 'course-v1:edX+TestX+Test_Course';
const courseName = 'Test course';
const username = 'username';
const unitId = courseSectionVerticalMock.xblock_info.id;

const renderPage = (path: string) =>
  renderRoutes([{
    path: '/course/:courseId',
    element: <CourseLayout />,
    children: [
      { index: true, element: <CourseOutlinePage /> },
      { path: 'container/:blockId/:sequenceId', element: <CourseUnitPage /> },
      { path: 'container/:blockId', element: <CourseUnitPage /> },
      { path: 'certificates', element: <CertificatesPage /> },
      { path: 'export', element: <ExportPage /> },
      { path: 'import', element: <ImportPage /> },
    ],
  }], `/course/${courseId}${path}`);

const pageTitle = (heading: string) => `${heading} | ${courseName} | ${getSiteConfig().siteName}`;

/** The page shows its one `main`, and sets its title. */
const expectPage = async (title: string) => {
  await waitFor(() => expect(Helmet.peek().title).toEqual(title));
  expect(await screen.findAllByRole('main')).toHaveLength(1);
};

describe('the course pages', () => {
  let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];

  beforeEach(() => {
    ({ axiosMock } = initializeMocks({ user: { userId: 1, username } }));
    // Without AuthZ, every permission is granted.
    mockWaffleFlags({ enableAuthzCourseAuthoring: false });
    axiosMock.onGet(getCourseDetailsUrl(courseId, username)).reply(200, { courseId, name: courseName });
  });

  it('shows the outline', async () => {
    axiosMock.onGet(getCourseOutlineIndexApiUrl(courseId)).reply(
      200,
      buildTestOutline({
        sections: [],
        overrides: { courseStructure: { displayName: courseName } },
      }),
    );
    renderPage('');
    await expectPage(pageTitle(outlineMessages.headingTitle.defaultMessage));
  });

  it('shows a unit', async () => {
    axiosMock.onGet(getCourseSectionVerticalApiUrl(unitId)).reply(200, courseSectionVerticalMock);
    axiosMock.onGet(getCourseVerticalChildrenApiUrl(unitId)).reply(200, courseVerticalChildrenMock);
    renderPage(`/container/${unitId}`);
    await expectPage(`${courseSectionVerticalMock.xblock_info.display_name} | ${getSiteConfig().siteName}`);
  });

  it('shows the certificates', async () => {
    axiosMock.onGet(getCertificatesApiUrl(courseId)).reply(200, { ...certificatesDataMock, courseTitle: courseName });
    renderPage('/certificates');
    await expectPage(pageTitle(certificatesMessages.headingTitleTabText.defaultMessage));
  });

  it('shows the export page', async () => {
    renderPage('/export');
    await expectPage(pageTitle(exportMessages.headingTitle.defaultMessage));
  });

  it('shows the import page', async () => {
    renderPage('/import');
    await expectPage(pageTitle(importMessages.headingTitle.defaultMessage));
  });
});
