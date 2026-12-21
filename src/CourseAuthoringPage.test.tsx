import type { ReactNode } from 'react';
import { getSiteConfig } from '@openedx/frontend-base';

import CourseAuthoringPage from './CourseAuthoringPage';
import PagesAndResources from './pages-and-resources/PagesAndResources';
import { getApiWaffleFlagsUrl, getCourseAppsApiUrl } from './data/api';
import { initializeMocks, renderRoutes } from './testUtils';
import { CourseAuthoringProvider, useCourseAuthoringContext } from './CourseAuthoringContext';
import { authoringCourseRole, authoringEditorRole } from './constants';
import { RequestStatus } from './data/constants';

const courseId = 'course-v1:edX+TestX+Test_Course';
const editorPath = `/course/${courseId}/editor/html/block-v1:edX+TestX+Test_Course+type@html+block@1`;
const pagePath = `/course/${courseId}/pages-and-resources`;
let axiosMock;

/** Page content that shows how far loading the course's details has got. */
const CourseDetailStatus = () => <span>{useCourseAuthoringContext().courseDetailStatus}</span>;

/**
 * Renders the page at `path` under course routes shaped like the ones in `src/routes.tsx`. The course route carries the
 * course role, the full-page editor carries the editor role, and the custom pages have their own editor at
 * `custom-pages/editor`.
 */
const renderComponent = (path: string, children?: ReactNode) => {
  const element = (
    <CourseAuthoringProvider courseId={courseId}>
      <CourseAuthoringPage>{children}</CourseAuthoringPage>
    </CourseAuthoringProvider>
  );
  return renderRoutes([{
    path: '/course/:courseId',
    handle: { roles: [authoringCourseRole] },
    children: [
      { path: 'editor/:blockType/:blockId?', handle: { roles: [authoringEditorRole] }, element },
      { path: 'custom-pages/*', element },
      { path: '*', element },
    ],
  }], path);
};

beforeEach(async () => {
  const mocks = initializeMocks();
  axiosMock = mocks.axiosMock;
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
    await mockStoreSuccess();
    const wrapper = renderComponent(editorPath, <PagesAndResources />);
    expect(wrapper.queryByRole('status')).not.toBeInTheDocument();
  });
  test('renders loading wheel on non editor pages', async () => {
    await mockStoreSuccess();
    const wrapper = renderComponent(pagePath, <PagesAndResources />);
    expect(wrapper.queryByRole('status')).toBeInTheDocument();
  });
  test('renders loading wheel on a course page whose path merely contains "/editor"', async () => {
    await mockStoreSuccess();
    const wrapper = renderComponent(`/course/${courseId}/custom-pages/editor`, <PagesAndResources />);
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
    const wrapper = renderComponent(pagePath);
    expect(await wrapper.findByTestId('notFoundAlert')).toBeInTheDocument();
  });
  test('does not render not found page on editor pages', async () => {
    await mockStoreNotFound();
    const wrapper = renderComponent(editorPath, <CourseDetailStatus />);
    // The page still shows its content once the course is known not to exist.
    expect(await wrapper.findByText(RequestStatus.NOT_FOUND)).toBeInTheDocument();
    expect(wrapper.queryByTestId('notFoundAlert')).not.toBeInTheDocument();
  });
  test('does not render not found page on other kinds of error', async () => {
    await mockStoreError();
    // Currently, loading errors are not handled, so we wait for the child
    // content to be rendered -which happens when request status is no longer
    // IN_PROGRESS but also not NOT_FOUND or DENIED- then check that the not
    // found alert is not present.
    const contentTestId = 'courseAuthoringPageContent';
    const wrapper = renderComponent(pagePath, <div data-testid={contentTestId} />);
    expect(await wrapper.findByTestId(contentTestId)).toBeInTheDocument();
    expect(wrapper.queryByTestId('notFoundAlert')).not.toBeInTheDocument();
  });
  const mockStoreDenied = async () => {
    axiosMock.onGet(
      `${getCourseAppsApiUrl()}/${courseId}`,
    ).reply(403, { response: { status: 403 } });
  };
  test('renders PermissionDeniedAlert when courseAppsApiStatus is DENIED', async () => {
    await mockStoreDenied();

    // Test PagesAndResources (which has the PermissionDeniedAlert logic),
    // not CourseAuthoringPage which is just the layout wrapper
    const wrapper = renderComponent(editorPath, <PagesAndResources />);
    expect(await wrapper.findByTestId('permissionDeniedAlert')).toBeInTheDocument();
  });
});
