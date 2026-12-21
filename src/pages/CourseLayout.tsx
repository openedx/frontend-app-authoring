import { PageWrap } from '@openedx/frontend-base';
import { Outlet, useParams } from 'react-router-dom';

import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import CourseAuthoringPage from '@src/CourseAuthoringPage';

/**
 * The layout route of `course/:courseId`. It wraps every course page in the course's context and page frame.
 * `PageWrap` (page-view analytics) sits inside the frame, so a course that is not found sends no page event.
 */
const CourseLayout = () => {
  const { courseId } = useParams();

  if (courseId === undefined) {
    // istanbul ignore next - This shouldn't be possible; it's just here to satisfy the type checker.
    throw new Error('Error: route is missing courseId.');
  }

  return (
    <CourseAuthoringProvider courseId={courseId}>
      <CourseAuthoringPage>
        <PageWrap>
          <Outlet />
        </PageWrap>
      </CourseAuthoringPage>
    </CourseAuthoringProvider>
  );
};

export default CourseLayout;
