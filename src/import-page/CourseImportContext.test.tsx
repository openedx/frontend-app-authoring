import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import {
  initializeMocks,
  render,
  screen,
  waitFor,
} from '@src/testUtils';
import userEvent from '@testing-library/user-event';

import { CourseImportProvider, useCourseImportContext } from './CourseImportContext';
import { getImportStatusApiUrl, postImportCourseApiUrl } from './data/api';
import { LAST_IMPORT_COOKIE_NAME } from './data/constants';

const courseId = 'course-v1:a+b+c';
const fileName = 'example.tar.gz';
// A site that serves Authoring under a basename of its own: the browser paths of the import page and the outline.
const basename = '/site';
const importPath = `${basename}/course/${courseId}/import`;
const outlinePath = `${basename}/course/${courseId}`;

/** Starts an upload, and shows what the import page restores from the cookie. */
const ImportProbe = () => {
  const {
    importTriggered,
    fileName: shownFileName,
    successDate,
    handleOnProcessUpload,
  } = useCourseImportContext();
  const upload = () => {
    const fileData = new FormData();
    fileData.append('file', new File(['file contents'], fileName, { type: 'application/gzip' }));
    void handleOnProcessUpload({ fileData, requestConfig: {}, handleError: jest.fn() });
  };
  return (
    <>
      <button type="button" onClick={upload}>Upload</button>
      {importTriggered && <p>Importing {shownFileName}</p>}
      {successDate && <p>Uploaded</p>}
    </>
  );
};

const renderImportPage = () =>
  render(
    <CourseAuthoringProvider courseId={courseId}>
      <CourseImportProvider>
        <ImportProbe />
      </CourseImportProvider>
    </CourseAuthoringProvider>,
    {
      path: '/course/:courseId/import',
      routerProps: { basename, initialEntries: [importPath] },
    },
  );

const hasImportCookie = () =>
  document.cookie.split('; ').some((cookie) => cookie.startsWith(`${LAST_IMPORT_COOKIE_NAME}=`));

describe('the last import cookie, under a site basename', () => {
  let axiosMock;

  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
    window.history.replaceState({}, '', importPath);
  });

  afterEach(() => {
    document.cookie = `${LAST_IMPORT_COOKIE_NAME}=; path=${importPath}; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
    window.history.replaceState({}, '', '/');
  });

  it('is set on the import page, even when the upload ends on another page, and read back there', async () => {
    let finishUpload: (response: [number, unknown]) => void = () => {};
    axiosMock.onPost(postImportCourseApiUrl(courseId)).reply(() =>
      new Promise((resolve) => {
        finishUpload = resolve;
      })
    );
    axiosMock.onGet(getImportStatusApiUrl(courseId, fileName)).reply(200, { importStatus: 1, message: '' });
    const user = userEvent.setup();
    const { unmount } = renderImportPage();

    await user.click(screen.getByRole('button', { name: 'Upload' }));
    await waitFor(() => expect(axiosMock.history.post).toHaveLength(1));

    // The user goes on to the outline, in the same site, before the upload is done.
    window.history.pushState({}, '', outlinePath);
    finishUpload([200, { importStatus: 1 }]);
    expect(await screen.findByText('Uploaded')).toBeInTheDocument();

    // The cookie is scoped to the import page: the outline does not see it, the import page does.
    expect(hasImportCookie()).toBe(false);
    window.history.pushState({}, '', importPath);
    expect(hasImportCookie()).toBe(true);

    // Coming back to the import page restores the import from it.
    unmount();
    renderImportPage();
    expect(await screen.findByText(`Importing ${fileName}`)).toBeInTheDocument();
  });
});
