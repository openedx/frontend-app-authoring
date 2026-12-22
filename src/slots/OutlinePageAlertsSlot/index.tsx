import { Slot } from '@openedx/frontend-base';

export const outlinePageAlertsSlotId = 'org.openedx.frontend.slot.authoring.outlinePageAlerts.v1';

export interface OutlinePageAlertsSlotProps {
  courseId: string;
}

const OutlinePageAlertsSlot = ({ courseId }: OutlinePageAlertsSlotProps) => (
  <Slot id={outlinePageAlertsSlotId} courseId={courseId} />
);

export default OutlinePageAlertsSlot;
