import { Slot } from '@openedx/frontend-base';

import OutlineSideBar from '@src/course-outline/outline-sidebar/OutlineSidebar';

export const courseAuthoringOutlineSidebarSlotId = 'org.openedx.frontend.slot.authoring.outlineSidebar.v1';

type Section = {
  id: string;
  displayName: string;
  graded: boolean;
  category: string;
};

export interface CourseAuthoringOutlineSidebarSlotProps {
  courseId: string;
  courseName: string;
  sections: Section[];
}

const CourseAuthoringOutlineSidebarSlot = ({
  courseId,
  courseName,
  sections,
}: CourseAuthoringOutlineSidebarSlotProps) => (
  <div className="sidebar sidebar-layout__aside">
    <Slot
      id={courseAuthoringOutlineSidebarSlotId}
      courseId={courseId}
      courseName={courseName}
      sections={sections}
    >
      <OutlineSideBar />
    </Slot>
  </div>
);

export default CourseAuthoringOutlineSidebarSlot;
