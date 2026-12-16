import { Slot } from '@openedx/frontend-base';

export const editFileAlertsSlotId = 'org.openedx.frontend.slot.authoring.editFileAlerts.v1';

export interface EditFileAlertsSlotProps {
  courseId: string;
}

const EditFileAlertsSlot = ({ courseId }: EditFileAlertsSlotProps) => (
  <Slot id={editFileAlertsSlotId} courseId={courseId} />
);

export default EditFileAlertsSlot;
