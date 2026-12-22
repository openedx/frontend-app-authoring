import userEvent from '@testing-library/user-event';
import { getSiteConfig } from '@openedx/frontend-base';
import { Helmet } from 'react-helmet';
import Cookies from 'universal-cookie';

import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import { useCourseUserPermissions } from '@src/authz/hooks';
import { getCourseDetailsUrl } from '@src/data/api';
import {
  initializeMocks,
  render,
  renderRoutes,
  screen,
  waitFor,
} from '@src/testUtils';
import stepperMessages from './export-stepper/messages';
import modalErrorMessages from './export-modal-error/messages';
import { getExportStatusApiUrl, postExportCourseApiUrl } from './data/api';
import { EXPORT_STAGES } from './data/constants';
import { exportPageMock } from './__mocks__';
import messages from './messages';
import CourseExportPage from './CourseExportPage';
import { CourseExportProvider } from './CourseExportContext';

let axiosMock;
let cookies;
const courseId = '123';
const courseName = 'About Node JS';

jest.mock('universal-cookie', () => {
  const mCookie = {
    get: jest.fn(),
    set: jest.fn(),
  };
  return jest.fn(() => mCookie);
});

jest.mock('@src/authz/hooks', () => ({
  useCourseUserPermissions: jest.fn(),
}));

const mockPermissions = (overrides = {}) =>
  jest.mocked(useCourseUserPermissions).mockReturnValue({
    isLoading: false,
    isAuthzEnabled: true,
    canImportCourse: true,
    canExportCourse: true,
    canExportTags: true,
    ...overrides,
  } as ReturnType<typeof useCourseUserPermissions>);

const renderComponent = () =>
  render(
    <CourseAuthoringProvider courseId={courseId}>
      <CourseExportProvider>
        <CourseExportPage />
      </CourseExportProvider>
    </CourseAuthoringProvider>,
  );

describe('<CourseExportPage />', () => {
  beforeEach(() => {
    const user = {
      userId: 1,
      username: 'username',
    };
    const mocks = initializeMocks({ user });
    axiosMock = mocks.axiosMock;
    axiosMock
      .onPost(postExportCourseApiUrl(courseId))
      .reply(200, exportPageMock);
    axiosMock
      .onGet(getCourseDetailsUrl(courseId, user.username))
      .reply(200, { courseId, name: courseName });
    axiosMock
      .onGet(getExportStatusApiUrl(courseId))
      .reply(200, { exportStatus: EXPORT_STAGES.PREPARING });
    cookies = new Cookies();
    cookies.get.mockReturnValue(null);
    mockPermissions();
  });

  it('should render page title correctly', async () => {
    renderComponent();
    await waitFor(() => {
      const helmet = Helmet.peek();
      expect(helmet.title).toEqual(
        `${messages.headingTitle.defaultMessage} | ${courseName} | ${getSiteConfig().siteName}`,
      );
    });
  });

  it('should render without errors', async () => {
    renderComponent();
    expect(await screen.findByText(messages.headingSubtitle.defaultMessage)).toBeInTheDocument();
    const exportPageElement = screen.getByText(messages.headingTitle.defaultMessage, {
      selector: 'h2.sub-header-title',
    });
    expect(exportPageElement).toBeInTheDocument();
    expect(screen.getByText(messages.titleUnderButton.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages.description2.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages.buttonTitle.defaultMessage)).toBeInTheDocument();
  });

  it('should start exporting on click', async () => {
    const user = userEvent.setup();
    const { container } = renderComponent();
    const button = container.querySelector('.btn-primary')!;
    await user.click(button);
    expect(screen.getByText(stepperMessages.stepperPreparingDescription.defaultMessage)).toBeInTheDocument();
  });

  it('should not fetch the export status before the export has started', async () => {
    let finishStartingExport: (response: [number, unknown]) => void = () => {};
    let isExportStarted = false;
    axiosMock
      .onPost(postExportCourseApiUrl(courseId))
      .reply(() =>
        new Promise((resolve) => {
          finishStartingExport = (response) => {
            isExportStarted = true;
            resolve(response);
          };
        })
      );
    // Until the new export task exists, Studio reports the previous export of the course.
    axiosMock
      .onGet(getExportStatusApiUrl(courseId))
      .reply(() => (isExportStarted
        ? [200, { exportStatus: EXPORT_STAGES.EXPORTING }]
        : [200, { exportStatus: EXPORT_STAGES.SUCCESS, exportOutput: '/previous-export.tar.gz' }])
      );
    const user = userEvent.setup();
    const { container } = renderComponent();

    await user.click(container.querySelector('.btn-primary')!);
    await waitFor(() => expect(axiosMock.history.post).toHaveLength(1));
    // eslint-disable-next-line no-promise-executor-return
    await new Promise((r) => setTimeout(r, 100));

    expect(axiosMock.history.get.filter((req) => req.url === getExportStatusApiUrl(courseId))).toHaveLength(0);
    expect(screen.queryByText(stepperMessages.downloadCourseButtonTitle.defaultMessage)).not.toBeInTheDocument();

    finishStartingExport([200, exportPageMock]);

    await waitFor(() => {
      expect(axiosMock.history.get.filter((req) => req.url === getExportStatusApiUrl(courseId))).toHaveLength(1);
    });
  });

  it('should show modal error', async () => {
    axiosMock
      .onGet(getExportStatusApiUrl(courseId))
      .reply(200, {
        exportStatus: EXPORT_STAGES.EXPORTING,
        exportError: { rawErrorMsg: 'test error', editUnitUrl: 'http://test-url.test' },
      });
    const user = userEvent.setup();
    const { container } = renderComponent();
    const startExportButton = container.querySelector('.btn-primary')!;
    await user.click(startExportButton);
    // eslint-disable-next-line no-promise-executor-return
    await new Promise((r) => setTimeout(r, 3500));
    expect(
      screen.getByText(
        /There has been a failure to export to XML at least one component. It is recommended that you go to the edit page and repair the error before attempting another export. Please check that all components on the page are valid and do not display any error messages. The raw error message is: test error/i,
      ),
    ).toBeInTheDocument();
    const closeModalWindowButton = screen.getByText('Return to export');
    await user.click(closeModalWindowButton);
    expect(screen.queryByText(modalErrorMessages.errorCancelButtonUnit.defaultMessage)).not.toBeInTheDocument();
    await user.click(closeModalWindowButton);
  });

  it('should fetch status without clicking when cookies has', async () => {
    cookies.get.mockReturnValue({ date: 1679787000 });
    renderComponent();
    expect(screen.getByText(stepperMessages.stepperPreparingDescription.defaultMessage)).toBeInTheDocument();
  });

  it('should show download path for relative path', async () => {
    axiosMock
      .onGet(getExportStatusApiUrl(courseId))
      .reply(200, { exportStatus: EXPORT_STAGES.SUCCESS, exportOutput: '/test-download-path.test' });
    const user = userEvent.setup();
    const { container } = renderComponent();
    const startExportButton = container.querySelector('.btn-primary')!;
    await user.click(startExportButton);
    const downloadButton = screen.getByText(stepperMessages.downloadCourseButtonTitle.defaultMessage);
    expect(downloadButton).toBeInTheDocument();
    expect(downloadButton.getAttribute('href')).toEqual(`${getSiteConfig().cmsBaseUrl}/test-download-path.test`);
  });

  it('should show download path for absolute path', async () => {
    axiosMock
      .onGet(getExportStatusApiUrl(courseId))
      .reply(200, { exportStatus: EXPORT_STAGES.SUCCESS, exportOutput: 'http://test-download-path.test' });
    const user = userEvent.setup();
    const { container } = renderComponent();
    const startExportButton = container.querySelector('.btn-primary')!;
    await user.click(startExportButton);
    const downloadButton = screen.getByText(stepperMessages.downloadCourseButtonTitle.defaultMessage);
    expect(downloadButton).toBeInTheDocument();
    expect(downloadButton.getAttribute('href')).toEqual('http://test-download-path.test');
  });

  it('displays an alert and sets status to DENIED when API responds with 403', async () => {
    axiosMock
      .onGet(getExportStatusApiUrl(courseId))
      .reply(403);
    const user = userEvent.setup();
    const { container } = renderComponent();
    const startExportButton = container.querySelector('.btn-primary')!;
    await user.click(startExportButton);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('does not show a connection error alert upon receiving a 404 response from the API', async () => {
    axiosMock
      .onGet(getExportStatusApiUrl(courseId))
      .reply(404);
    const user = userEvent.setup();
    const { container } = renderComponent();
    const startExportButton = container.querySelector('.btn-primary')!;
    await user.click(startExportButton);
    expect(screen.getByText(stepperMessages.stepperPreparingDescription.defaultMessage)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows PermissionDeniedAlert when user lacks export permission', async () => {
    mockPermissions({ canExportCourse: false });
    renderComponent();
    expect(await screen.findByTestId('permissionDeniedAlert')).toBeInTheDocument();
    expect(screen.queryByText(messages.headingSubtitle.defaultMessage)).not.toBeInTheDocument();
  });

  it('shows a loading spinner while permissions are loading', async () => {
    mockPermissions({ isLoading: true, canExportCourse: false });
    renderComponent();
    expect(await screen.findByRole('status')).toBeInTheDocument();
    expect(screen.queryByTestId('permissionDeniedAlert')).not.toBeInTheDocument();
    expect(screen.queryByText(messages.headingSubtitle.defaultMessage)).not.toBeInTheDocument();
  });

  describe('has one main landmark', () => {
    it('when loaded', async () => {
      renderComponent();
      const heading = await screen.findByText(messages.headingTitle.defaultMessage, { selector: 'h2' });
      expect(screen.getAllByRole('main')).toHaveLength(1);
      expect(screen.getByRole('main')).toContainElement(heading);
    });

    it('while permissions are loading', async () => {
      mockPermissions({ isLoading: true, canExportCourse: false });
      renderComponent();
      const spinner = await screen.findByRole('status');
      expect(screen.getAllByRole('main')).toHaveLength(1);
      expect(screen.getByRole('main')).toContainElement(spinner);
    });

    it('when the user may not export', async () => {
      mockPermissions({ canExportCourse: false });
      renderComponent();
      const alert = await screen.findByTestId('permissionDeniedAlert');
      expect(screen.getAllByRole('main')).toHaveLength(1);
      expect(screen.getByRole('main')).toContainElement(alert);
    });

    it('when the export status is denied', async () => {
      axiosMock
        .onGet(getExportStatusApiUrl(courseId))
        .reply(403);
      cookies.get.mockReturnValue({ date: 1679787000 });
      renderComponent();
      const alert = await screen.findByRole('alert');
      expect(screen.getAllByRole('main')).toHaveLength(1);
      expect(screen.getByRole('main')).toContainElement(alert);
    });
  });

  describe('after an export error', () => {
    const unitKey = 'block-v1:a+b+c+type@vertical+block@unit1';

    const renderExportRoutes = () =>
      renderRoutes([
        {
          path: '/course/:courseId/export',
          element: (
            <CourseAuthoringProvider courseId={courseId}>
              <CourseExportProvider>
                <CourseExportPage />
              </CourseExportProvider>
            </CourseAuthoringProvider>
          ),
        },
        { path: '/course/:courseId', element: <p>The outline</p> },
        { path: '/course/:courseId/container/:blockId', element: <p>The unit</p> },
      ], `/course/${courseId}/export`);

    it('goes to the unit that failed through the router', async () => {
      axiosMock
        .onGet(getExportStatusApiUrl(courseId))
        .reply(200, {
          exportStatus: EXPORT_STAGES.EXPORTING,
          exportError: { rawErrorMsg: 'test error', editUnitUrl: `/container/${unitKey}` },
        });
      cookies.get.mockReturnValue({ date: 1679787000 });
      const { router } = renderExportRoutes();

      const user = userEvent.setup();
      await user.click(
        await screen.findByRole('button', { name: modalErrorMessages.errorActionButtonUnit.defaultMessage }),
      );

      expect(await screen.findByText('The unit')).toBeInTheDocument();
      expect(router.state.location.pathname).toBe(`/course/${courseId}/container/${unitKey}`);
    });

    it('goes to the course outline through the router when no unit is known', async () => {
      axiosMock
        .onGet(getExportStatusApiUrl(courseId))
        .reply(200, {
          exportStatus: EXPORT_STAGES.EXPORTING,
          exportError: { rawErrorMsg: 'test error' },
        });
      cookies.get.mockReturnValue({ date: 1679787000 });
      const { router } = renderExportRoutes();

      const user = userEvent.setup();
      await user.click(
        await screen.findByRole('button', {
          name: modalErrorMessages.errorActionButtonNotUnit.defaultMessage,
        }),
      );

      expect(await screen.findByText('The outline')).toBeInTheDocument();
      expect(router.state.location.pathname).toBe(`/course/${courseId}`);
    });
  });
});
