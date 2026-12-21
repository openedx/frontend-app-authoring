import { Outlet, useLocation } from 'react-router-dom';

import { CourseAuthoringProvider, useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import {
  act,
  initializeMocks,
  renderRoutes,
  screen,
} from '../testUtils';
import SubsectionUnitRedirect from './SubsectionUnitRedirect';
import { getXBlockApiUrl } from '../course-outline/data/api';

let axiosMock;
const courseId = '123';
const subsectionId = 'block-v1:edX+DemoX+Demo_Course+type@sequential+block@19a30717eff543078a5d94ae9d6c18a5';
const unitId = 'block-v1:edX+DemoX+Demo_Course+type@vertical+block@1';

const expectedCourseItemDataWithUnit = {
  childInfo: {
    children: [
      {
        id: unitId,
      },
    ],
  },
};

const expectedCourseItemDataWithoutUnit = [{
  childInfo: {
    children: [],
  },
}];

const CourseLayout = () => (
  <CourseAuthoringProvider courseId={courseId}>
    <Outlet />
  </CourseAuthoringProvider>
);

/** Where the redirect lands: the page, and the address with its query. */
const Page = ({ name }: { name: string; }) => {
  const location = useLocation();
  const { courseId: contextCourseId } = useCourseAuthoringContext();
  return <>{`${name} of ${contextCourseId} at ${location.pathname}${location.search}`}</>;
};

// The routes of `src/routes.tsx` the redirect goes between, with stand-ins for the pages.
const routes = [{
  path: '/course/:courseId',
  element: <CourseLayout />,
  children: [
    { index: true, element: <Page name="Outline" /> },
    { path: 'subsection/:subsectionId', element: <SubsectionUnitRedirect /> },
    { path: 'container/:blockId', element: <Page name="Unit" /> },
  ],
}];

/** Opens the outline, then follows a link to the subsection, as the breadcrumbs do. */
const openSubsectionFromOutline = async () => {
  const { router } = renderRoutes(routes, `/course/${courseId}`);
  await screen.findByText(`Outline of ${courseId}`, { exact: false });
  await act(() => router.navigate(`/course/${courseId}/subsection/${subsectionId}`));
  return router;
};

describe('SubsectionUnitRedirect', () => {
  beforeEach(() => {
    const mocks = initializeMocks();
    axiosMock = mocks.axiosMock;
  });

  it('navigates to first unit if available', async () => {
    axiosMock
      .onGet(getXBlockApiUrl(subsectionId))
      .reply(200, expectedCourseItemDataWithUnit);

    await openSubsectionFromOutline();

    expect(
      await screen.findByText(
        `Unit of ${courseId} at /course/${courseId}/container/${encodeURIComponent(unitId)}`,
      ),
    ).toBeInTheDocument();
  });

  it('navigates to course page with show param if no units present', async () => {
    axiosMock
      .onGet(getXBlockApiUrl(subsectionId))
      .reply(200, expectedCourseItemDataWithoutUnit);

    await openSubsectionFromOutline();

    expect(
      await screen.findByText(
        `Outline of ${courseId} at /course/${courseId}?show=${encodeURIComponent(subsectionId)}`,
      ),
    ).toBeInTheDocument();
  });

  it('replaces its own history entry, so that Back skips it', async () => {
    axiosMock
      .onGet(getXBlockApiUrl(subsectionId))
      .reply(200, expectedCourseItemDataWithUnit);

    const router = await openSubsectionFromOutline();
    await screen.findByText(`Unit of ${courseId}`, { exact: false });

    await act(() => router.navigate(-1));

    expect(await screen.findByText(`Outline of ${courseId} at /course/${courseId}`)).toBeInTheDocument();
  });
});
