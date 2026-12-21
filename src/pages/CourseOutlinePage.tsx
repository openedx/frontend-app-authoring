import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import {
  CourseOutline,
  CourseOutlineProvider,
  OutlineSidebarPagesProvider,
  OutlineSidebarProvider,
} from '@src/course-outline';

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
