import { Slot } from '@openedx/frontend-base';

export const additionalCourseContentPluginSlotId =
  'org.openedx.frontend.slot.authoring.additionalCourseContentPlugin.v1';

export interface AdditionalCourseContentPluginSlotProps {
  courseId: string;
}

const AdditionalCourseContentPluginSlot = ({ courseId }: AdditionalCourseContentPluginSlotProps) => (
  <Slot id={additionalCourseContentPluginSlotId} courseId={courseId} />
);

export default AdditionalCourseContentPluginSlot;
