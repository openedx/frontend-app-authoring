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
 * The sidebar beside the course outline. It has no default content. Its pages are widgets that the outline sidebar app
 * adds (`src/widgets/OutlineSidebar/app.tsx`). The layout shows them as a sidebar column, drawn only when there is a
 * page. The current page and its state come from `OutlineSidebarProvider`, which wraps the outline. This module does
 * not import the pages' code, which loads with each page.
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
