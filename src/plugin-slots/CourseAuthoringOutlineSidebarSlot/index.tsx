// FB-TODO(plugin-slots): port to the Slot API (F8)
import { PluginSlot } from '@openedx/frontend-plugin-framework';

import OutlineSideBar from '@src/course-outline/outline-sidebar/OutlineSidebar';

export const CourseAuthoringOutlineSidebarSlot = ({
  courseId,
  courseName,
  sections,
}: CourseAuthoringOutlineSidebarSlotProps) => (
  <div className="sidebar sidebar-layout__aside">
    <PluginSlot
      id="org.openedx.frontend.authoring.course_outline_sidebar.v1"
      idAliases={['course_authoring_outline_sidebar_slot']}
      pluginProps={{
        courseId,
        courseName,
        sections,
      }}
    >
      <OutlineSideBar />
    </PluginSlot>
  </div>
);

type Section = {
  id: string;
  displayName: string;
  graded: boolean;
  category: string;
};

interface CourseAuthoringOutlineSidebarSlotProps {
  courseId: string;
  courseName: string;
  sections: Section[];
}
