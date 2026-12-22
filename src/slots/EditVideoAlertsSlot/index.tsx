import { Slot } from '@openedx/frontend-base';

export const editVideoAlertsSlotId = 'org.openedx.frontend.slot.authoring.editVideoAlerts.v1';

export interface EditVideoAlertsSlotProps {
  courseId: string;
}

const EditVideoAlertsSlot = ({ courseId }: EditVideoAlertsSlotProps) => (
  <Slot id={editVideoAlertsSlotId} courseId={courseId} />
);

export default EditVideoAlertsSlot;
