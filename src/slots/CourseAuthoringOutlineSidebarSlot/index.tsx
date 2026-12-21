import { Slot } from '@openedx/frontend-base';

import { SidebarSlotLayout } from '@src/generic/sidebar/SidebarSlotLayout';

import { courseAuthoringOutlineSidebarSlotId } from './slotId';

export { courseAuthoringOutlineSidebarSlotId };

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

/**
 * The sidebar beside the course outline. It has no default content: its pages are widgets, which the outline sidebar
 * app adds (`src/widgets/OutlineSidebar/app.tsx`), and its layout shows them as a sidebar, a column it draws only when
 * there is a page. The page and its state come from `OutlineSidebarProvider`, around the outline. Kept free of the
 * pages' code, which loads with them.
 */
const CourseAuthoringOutlineSidebarSlot = ({
  courseId,
  courseName,
  sections,
}: CourseAuthoringOutlineSidebarSlotProps) => (
  <Slot
    id={courseAuthoringOutlineSidebarSlotId}
    layout={SidebarSlotLayout}
    courseId={courseId}
    courseName={courseName}
    sections={sections}
  />
);

export default CourseAuthoringOutlineSidebarSlot;
