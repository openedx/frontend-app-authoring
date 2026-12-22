import { Slot } from '@openedx/frontend-base';

import { SidebarSlotLayout } from '@src/generic/sidebar/SidebarSlotLayout';

import { outlineSidebarSlotId } from './slotId';

export { outlineSidebarSlotId };

type Section = {
  id: string;
  displayName: string;
  graded: boolean;
  category: string;
};

export interface OutlineSidebarSlotProps {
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
const OutlineSidebarSlot = ({
  courseId,
  courseName,
  sections,
}: OutlineSidebarSlotProps) => (
  <Slot
    id={outlineSidebarSlotId}
    layout={SidebarSlotLayout}
    courseId={courseId}
    courseName={courseName}
    sections={sections}
  />
);

export default OutlineSidebarSlot;
