import { Slot } from '@openedx/frontend-base';

import type { XBlock } from '@src/data/types';

export const courseOutlineUnitCardExtraActionsSlotId =
  'org.openedx.frontend.slot.authoring.outlineUnitCardExtraActions.v1';

export interface CourseOutlineUnitCardExtraActionsSlotProps {
  courseId: string;
  unit: XBlock;
  subsection: XBlock;
  section: XBlock;
}

const CourseOutlineUnitCardExtraActionsSlot = ({
  courseId,
  unit,
  subsection,
  section,
}: CourseOutlineUnitCardExtraActionsSlotProps) => (
  <Slot
    id={courseOutlineUnitCardExtraActionsSlotId}
    courseId={courseId}
    unit={unit}
    subsection={subsection}
    section={section}
  />
);

export default CourseOutlineUnitCardExtraActionsSlot;
