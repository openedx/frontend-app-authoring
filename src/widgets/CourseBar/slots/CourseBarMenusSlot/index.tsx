import { Slot } from '@openedx/frontend-base';

export const courseBarMenusSlotId = 'org.openedx.frontend.slot.authoring.courseBar.menus.v1';

export interface CourseBarMenusSlotProps {
  courseId: string;
}

/**
 * The slot for the course bar's menus. It has no default content. The course bar adds the Content, Settings and Tools
 * menus to it as widgets, so a site can remove one or add its own. This file does not import the menus' code, which
 * loads with the bar.
 */
const CourseBarMenusSlot = ({ courseId }: CourseBarMenusSlotProps) => (
  <Slot id={courseBarMenusSlotId} courseId={courseId} />
);

export default CourseBarMenusSlot;
