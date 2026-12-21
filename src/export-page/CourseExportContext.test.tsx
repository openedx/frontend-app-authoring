import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import {
  initializeMocks,
  render,
  screen,
  waitFor,
} from '@src/testUtils';
import userEvent from '@testing-library/user-event';

import { CourseExportProvider, useCourseExportContext } from './CourseExportContext';
import { getExportStatusApiUrl, postExportCourseApiUrl } from './data/api';
import { EXPORT_STAGES, LAST_EXPORT_COOKIE_NAME } from './data/constants';

const courseId = 'course-v1:a+b+c';
// A site that serves Authoring under a basename of its own: the browser paths of the export page and the outline.
const basename = '/site';
const exportPath = `${basename}/course/${courseId}/export`;
const outlinePath = `${basename}/course/${courseId}`;

/** Starts an export, and shows what the export page restores from the cookie. */
const ExportProbe = () => {
  const { exportTriggered, successDate, handleStartExportingCourse } = useCourseExportContext();
  return (
    <>
      <button type="button" onClick={handleStartExportingCourse}>Export</button>
      {exportTriggered && <p>Exporting</p>}
      {successDate && <p>Started</p>}
    </>
  );
};

const renderExportPage = () =>
  render(
    <CourseAuthoringProvider courseId={courseId}>
      <CourseExportProvider>
        <ExportProbe />
      </CourseExportProvider>
    </CourseAuthoringProvider>,
    {
      path: '/course/:courseId/export',
      routerProps: { basename, initialEntries: [exportPath] },
    },
  );

const hasExportCookie = () =>
  document.cookie.split('; ').some((cookie) => cookie.startsWith(`${LAST_EXPORT_COOKIE_NAME}=`));

describe('the last export cookie, under a site basename', () => {
  let axiosMock;

  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
    window.history.replaceState({}, '', exportPath);
  });

  afterEach(() => {
    document.cookie = `${LAST_EXPORT_COOKIE_NAME}=; path=${exportPath}; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
    window.history.replaceState({}, '', '/');
  });

  it('is set on the export page, even when the export starts on another page, and read back there', async () => {
    let finishStarting: (response: [number, unknown]) => void = () => {};
    axiosMock.onPost(postExportCourseApiUrl(courseId)).reply(() =>
      new Promise((resolve) => {
        finishStarting = resolve;
      })
    );
    axiosMock.onGet(getExportStatusApiUrl(courseId)).reply(200, { exportStatus: EXPORT_STAGES.EXPORTING });
    const user = userEvent.setup();
    const { unmount } = renderExportPage();

    await user.click(screen.getByRole('button', { name: 'Export' }));
    await waitFor(() => expect(axiosMock.history.post).toHaveLength(1));

    // The user goes on to the outline, in the same site, before Studio has accepted the export.
    window.history.pushState({}, '', outlinePath);
    finishStarting([200, { exportStatus: EXPORT_STAGES.PREPARING }]);
    expect(await screen.findByText('Started')).toBeInTheDocument();

    // The cookie is scoped to the export page: the outline does not see it, the export page does.
    expect(hasExportCookie()).toBe(false);
    window.history.pushState({}, '', exportPath);
    expect(hasExportCookie()).toBe(true);

    // Coming back to the export page restores the export from it.
    unmount();
    renderExportPage();
    expect(await screen.findByText('Exporting')).toBeInTheDocument();
  });
});
