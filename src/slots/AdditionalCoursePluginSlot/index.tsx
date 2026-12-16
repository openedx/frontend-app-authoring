import { Slot } from '@openedx/frontend-base';

export const additionalCoursePluginSlotId = 'org.openedx.frontend.slot.authoring.additionalCoursePlugin.v1';

export interface AdditionalCoursePluginSlotProps {
  courseId: string;
}

const AdditionalCoursePluginSlot = ({ courseId }: AdditionalCoursePluginSlotProps) => (
  <Slot id={additionalCoursePluginSlotId} courseId={courseId} />
);

export default AdditionalCoursePluginSlot;
