import { useCourseAuthoringContext } from '../CourseAuthoringContext';
import {
  CourseOutline,
  CourseOutlineProvider,
  OutlineSidebarPagesProvider,
  OutlineSidebarProvider,
} from '../course-outline';

const CourseOutlinePage = () => {
  const { courseId } = useCourseAuthoringContext();
  return (
    // Keyed by course, so that switching courses starts the outline's state afresh.
    <CourseOutlineProvider key={courseId}>
      <OutlineSidebarPagesProvider>
        <OutlineSidebarProvider>
          <CourseOutline />
        </OutlineSidebarProvider>
      </OutlineSidebarPagesProvider>
    </CourseOutlineProvider>
  );
};

export default CourseOutlinePage;
