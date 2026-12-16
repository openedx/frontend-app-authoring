import { Slot } from '@openedx/frontend-base';

export const courseOutlinePageAlertsSlotId = 'org.openedx.frontend.slot.authoring.outlinePageAlerts.v1';

export interface CourseOutlinePageAlertsSlotProps {
  courseId: string;
}

const CourseOutlinePageAlertsSlot = ({ courseId }: CourseOutlinePageAlertsSlotProps) => (
  <Slot id={courseOutlinePageAlertsSlotId} courseId={courseId} />
);

export default CourseOutlinePageAlertsSlot;
