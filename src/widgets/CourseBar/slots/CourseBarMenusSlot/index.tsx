import { Slot } from '@openedx/frontend-base';

export const courseBarMenusSlotId = 'org.openedx.frontend.slot.authoring.courseBar.menus.v1';

export interface CourseBarMenusSlotProps {
  courseId: string;
}

/**
 * The course bar's menus. It has no default content: the Content, Settings and Tools menus are widgets the course bar
 * adds to it, so a site can remove one or add its own. Kept free of the menus' code, which loads with the bar.
 */
const CourseBarMenusSlot = ({ courseId }: CourseBarMenusSlotProps) => (
  <Slot id={courseBarMenusSlotId} courseId={courseId} />
);

export default CourseBarMenusSlot;
