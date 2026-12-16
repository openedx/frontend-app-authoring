import { getSiteConfig } from '@openedx/frontend-base';

import CourseAuthoringPage from './CourseAuthoringPage';
import PagesAndResources from './pages-and-resources/PagesAndResources';
import { getApiWaffleFlagsUrl, getCourseAppsApiUrl, getCourseDetailsUrl } from './data/api';
import { getStudioHomeApiUrl, getStudioHomeData } from './studio-home/data/api';
import { studioHomeQueryKeys } from './studio-home/data/apiHooks';
import studioHomeMock from './studio-home/__mocks__/studioHomeMock';
import { initializeMocks, render, waitFor } from './testUtils';
import { CourseAuthoringProvider } from './CourseAuthoringContext';

const courseId = 'course-v1:edX+TestX+Test_Course';
let mockPathname = '/evilguy/';
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useLocation: () => ({
    pathname: mockPathname,
  }),
}));
let axiosMock;
let queryClient;

const renderComponent = children =>
  render(
    <CourseAuthoringProvider courseId={courseId}>
      {children}
    </CourseAuthoringProvider>,
  );

beforeEach(async () => {
  const mocks = initializeMocks();
  axiosMock = mocks.axiosMock;
  queryClient = mocks.queryClient;
  axiosMock
    .onGet(getApiWaffleFlagsUrl(courseId))
    .reply(200, {});
});

describe('Editor Pages Load no header', () => {
  const mockStoreSuccess = async () => {
    const apiBaseUrl = getSiteConfig().cmsBaseUrl;
    const courseAppsApiUrl = `${apiBaseUrl}/api/course_apps/v1/apps`;
    axiosMock.onGet(`${courseAppsApiUrl}/${courseId}`).reply(200, {
      response: { status: 200 },
    });
  };
  test('renders no loading wheel on editor pages', async () => {
    mockPathname = '/editor/';
    await mockStoreSuccess();
    const wrapper = renderComponent(
      <CourseAuthoringPage>
        <PagesAndResources />
      </CourseAuthoringPage>,
    );
    expect(wrapper.queryByRole('status')).not.toBeInTheDocument();
  });
  test('renders loading wheel on non editor pages', async () => {
    mockPathname = '/evilguy/';
    await mockStoreSuccess();
    const wrapper = renderComponent(
      <CourseAuthoringPage>
        <PagesAndResources />
      </CourseAuthoringPage>,
    );
    expect(wrapper.queryByRole('status')).toBeInTheDocument();
  });
});

describe('Course authoring page', () => {
  const lmsApiBaseUrl = getSiteConfig().lmsBaseUrl;
  const courseDetailApiUrl = `${lmsApiBaseUrl}/api/courses/v1/courses`;
  const mockStoreNotFound = async () => {
    axiosMock.onGet(
      `${courseDetailApiUrl}/${courseId}?username=abc123`,
    ).reply(404, {
      response: { status: 404 },
    });
  };
  const mockStoreError = async () => {
    axiosMock.onGet(
      `${courseDetailApiUrl}/${courseId}?username=abc123`,
    ).reply(500, {
      response: { status: 500 },
    });
  };
  test('renders not found page on non-existent course key', async () => {
    await mockStoreNotFound();
    const wrapper = renderComponent(<CourseAuthoringPage />);
    expect(await wrapper.findByTestId('notFoundAlert')).toBeInTheDocument();
  });
  test('does not render not found page on other kinds of error', async () => {
    await mockStoreError();
    // Currently, loading errors are not handled, so we wait for the child
    // content to be rendered -which happens when request status is no longer
    // IN_PROGRESS but also not NOT_FOUND or DENIED- then check that the not
    // found alert is not present.
    const contentTestId = 'courseAuthoringPageContent';
    const wrapper = renderComponent(
      <CourseAuthoringPage>
        <div data-testid={contentTestId} />
      </CourseAuthoringPage>,
    );
    expect(await wrapper.findByTestId(contentTestId)).toBeInTheDocument();
    expect(wrapper.queryByTestId('notFoundAlert')).not.toBeInTheDocument();
  });
  const mockStoreDenied = async () => {
    axiosMock.onGet(
      `${getCourseAppsApiUrl()}/${courseId}`,
    ).reply(403, { response: { status: 403 } });
  };
  test('renders PermissionDeniedAlert when courseAppsApiStatus is DENIED', async () => {
    mockPathname = '/editor/';
    await mockStoreDenied();

    // Test PagesAndResources (which has the PermissionDeniedAlert logic),
    // not CourseAuthoringPage which is just the layout wrapper
    const wrapper = renderComponent(
      <CourseAuthoringPage>
        <PagesAndResources />
      </CourseAuthoringPage>,
    );
    expect(await wrapper.findByTestId('permissionDeniedAlert')).toBeInTheDocument();
  });
});

describe('Course authoring page header', () => {
  beforeEach(() => {
    mockPathname = '/course/';
    axiosMock.onGet(getCourseDetailsUrl(courseId, 'abc123')).reply(200, {
      course_id: courseId,
      name: 'Demonstration Course',
      number: 'TestX',
      org: 'edX',
    });
  });

  it('loads the Studio Home data that the header menus read, once', async () => {
    // Like the app: don't refetch a query that was loaded less than an hour ago.
    queryClient.setDefaultOptions({ queries: { retry: false, staleTime: 60 * 60_000 } });
    axiosMock.onGet(getStudioHomeApiUrl()).reply(200, {
      ...studioHomeMock,
      librariesV2Enabled: true,
      canAccessAdvancedSettings: true,
    });
    const { container } = renderComponent(<CourseAuthoringPage />);

    // The header only shows up once the course details are loaded. It reads the
    // Studio Home data (for its content and settings menus) from the same query.
    await waitFor(() => expect(container.querySelector('.studio-header')).toBeInTheDocument());
    await waitFor(() => {
      expect(queryClient.getQueryData(studioHomeQueryKeys.home())).toMatchObject({
        librariesV2Enabled: true,
        canAccessAdvancedSettings: true,
      });
    });
    expect(axiosMock.history.get.filter((req) => req.url === getStudioHomeApiUrl()).length).toEqual(1);
  });

  it('loads the Studio Home data again when a course is opened, even if it is cached', async () => {
    // Like the app: don't refetch a query that was loaded less than an hour ago.
    queryClient.setDefaultOptions({ queries: { retry: false, staleTime: 60 * 60_000 } });
    queryClient.setQueryData(studioHomeQueryKeys.home(), { ...studioHomeMock, librariesV2Enabled: false });
    axiosMock.onGet(getStudioHomeApiUrl()).reply(200, { ...studioHomeMock, librariesV2Enabled: true });

    renderComponent(<CourseAuthoringPage />);

    await waitFor(() => {
      expect(queryClient.getQueryData(studioHomeQueryKeys.home())).toMatchObject({ librariesV2Enabled: true });
    });
    expect(axiosMock.history.get.filter((req) => req.url === getStudioHomeApiUrl()).length).toEqual(1);
  });

  it('tries to load the Studio Home data again when a course is opened, if it failed before', async () => {
    queryClient.setDefaultOptions({ queries: { retry: false, staleTime: 60 * 60_000 } });
    axiosMock.onGet(getStudioHomeApiUrl()).replyOnce(500);
    await expect(queryClient.fetchQuery({
      queryKey: studioHomeQueryKeys.home(),
      queryFn: getStudioHomeData,
    })).rejects.toThrow('Request failed with status code 500');
    axiosMock.onGet(getStudioHomeApiUrl()).reply(200, { ...studioHomeMock, librariesV2Enabled: true });

    renderComponent(<CourseAuthoringPage />);

    await waitFor(() => {
      expect(queryClient.getQueryData(studioHomeQueryKeys.home())).toMatchObject({ librariesV2Enabled: true });
    });
  });
});
