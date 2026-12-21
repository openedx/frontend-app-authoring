import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Helmet } from 'react-helmet';
import Cookies from 'universal-cookie';

import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import { useCourseUserPermissions } from '@src/authz/hooks';
import { getCourseDetailsUrl } from '@src/data/api';
import {
  initializeMocks,
  render,
  renderRoutes,
  waitFor,
} from '@src/testUtils';
import messages from './messages';
import CourseImportPage from './CourseImportPage';
import { getImportStatusApiUrl } from './data/api';
import { IMPORT_STAGES } from './data/constants';
import stepperMessages from './import-stepper/messages';
import { getSiteConfig } from '@openedx/frontend-base';
import { CourseImportProvider } from './CourseImportContext';

let axiosMock;
let cookies;
const courseId = '123';
const courseName = 'About Node JS';

jest.mock('universal-cookie', () => {
  const Cookie = {
    get: jest.fn(),
    set: jest.fn(),
  };
  return jest.fn(() => Cookie);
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
      <CourseImportProvider>
        <CourseImportPage />
      </CourseImportProvider>
    </CourseAuthoringProvider>,
  );

describe('<CourseImportPage />', () => {
  beforeEach(() => {
    const user = {
      userId: 1,
      username: 'username',
    };
    const mocks = initializeMocks({ user });
    axiosMock = mocks.axiosMock;
    axiosMock
      .onGet(getImportStatusApiUrl(courseId, 'testFileName.test'))
      .reply(200, { importStatus: 1, message: '' });
    axiosMock
      .onGet(getCourseDetailsUrl(courseId, user.username))
      .reply(200, { courseId, name: courseName });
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
    const importPageElement = screen.getByText(messages.headingTitle.defaultMessage, {
      selector: 'h2.sub-header-title',
    });
    expect(importPageElement).toBeInTheDocument();
    expect(screen.getByText(messages.description1.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages.description2.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages.description3.defaultMessage)).toBeInTheDocument();
  });

  it('should fetch status without clicking when cookies has', async () => {
    cookies.get.mockReturnValue({ date: 1679787000, fileName: 'testFileName.test' });
    renderComponent();
    expect(screen.getByText(stepperMessages.stepperUnpackingDescription.defaultMessage)).toBeInTheDocument();
  });

  it('should show error', async () => {
    const errorMessage = 'This is a test error message';
    axiosMock
      .onGet(getImportStatusApiUrl(courseId, 'testFileName.tar.gz'))
      .reply(200, { importStatus: -IMPORT_STAGES.UPDATING, message: errorMessage });
    cookies.get.mockReturnValue({ date: 1679787000, fileName: 'testFileName.tar.gz' });
    renderComponent();
    expect(await screen.findByText(errorMessage)).toBeInTheDocument();
  });

  it('should show success button', async () => {
    axiosMock
      .onGet(getImportStatusApiUrl(courseId, 'testFileName.tar.gz'))
      .reply(200, { importStatus: IMPORT_STAGES.SUCCESS, message: '' });
    cookies.get.mockReturnValue({ date: 1679787000, fileName: 'testFileName.tar.gz' });
    renderComponent();
    expect(await screen.findByText(stepperMessages.viewOutlineButton.defaultMessage)).toBeInTheDocument();
  });

  it('displays an alert and sets status to DENIED when API responds with 403', async () => {
    axiosMock
      .onGet(getImportStatusApiUrl(courseId, 'testFileName.tar.gz'))
      .reply(403);
    cookies.get.mockReturnValue({ date: 1679787000, fileName: 'testFileName.tar.gz' });
    renderComponent();
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });

  it('shows an error message upon receiving a 404 response from the API', async () => {
    axiosMock
      .onGet(getImportStatusApiUrl(courseId, 'testFileName.tar.gz'))
      .reply(404);
    cookies.get.mockReturnValue({ date: 1679787000, fileName: 'testFileName.tar.gz' });
    renderComponent();
    expect(await screen.findByText(messages.defaultErrorMessage.defaultMessage)).toBeInTheDocument();
  });

  it('shows PermissionDeniedAlert when user lacks import permission', async () => {
    mockPermissions({ canImportCourse: false });
    renderComponent();
    expect(await screen.findByTestId('permissionDeniedAlert')).toBeInTheDocument();
    expect(screen.queryByText(messages.headingSubtitle.defaultMessage)).not.toBeInTheDocument();
  });

  it('shows a loading spinner while permissions are loading', async () => {
    mockPermissions({ isLoading: true, canImportCourse: false });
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
      mockPermissions({ isLoading: true, canImportCourse: false });
      renderComponent();
      const spinner = await screen.findByRole('status');
      expect(screen.getAllByRole('main')).toHaveLength(1);
      expect(screen.getByRole('main')).toContainElement(spinner);
    });

    it('when the user may not import', async () => {
      mockPermissions({ canImportCourse: false });
      renderComponent();
      const alert = await screen.findByTestId('permissionDeniedAlert');
      expect(screen.getAllByRole('main')).toHaveLength(1);
      expect(screen.getByRole('main')).toContainElement(alert);
    });

    it('when the import status is denied', async () => {
      axiosMock
        .onGet(getImportStatusApiUrl(courseId, 'testFileName.tar.gz'))
        .reply(403);
      cookies.get.mockReturnValue({ date: 1679787000, fileName: 'testFileName.tar.gz' });
      renderComponent();
      const alert = await screen.findByRole('alert');
      expect(screen.getAllByRole('main')).toHaveLength(1);
      expect(screen.getByRole('main')).toContainElement(alert);
    });
  });

  it('goes to the course outline through the router once the import is done, in place of the import page', async () => {
    axiosMock
      .onGet(getImportStatusApiUrl(courseId, 'testFileName.tar.gz'))
      .reply(200, { importStatus: IMPORT_STAGES.SUCCESS, message: '' });
    cookies.get.mockReturnValue({ date: 1679787000, fileName: 'testFileName.tar.gz' });
    const { router } = renderRoutes([
      {
        path: '/course/:courseId/import',
        element: (
          <CourseAuthoringProvider courseId={courseId}>
            <CourseImportProvider>
              <CourseImportPage />
            </CourseImportProvider>
          </CourseAuthoringProvider>
        ),
      },
      { path: '/course/:courseId', element: <p>The outline</p> },
    ], `/course/${courseId}/import`);

    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: stepperMessages.viewOutlineButton.defaultMessage }));

    expect(await screen.findByText('The outline')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/course/${courseId}`);
    expect(router.state.historyAction).toBe('REPLACE');
  });
});
