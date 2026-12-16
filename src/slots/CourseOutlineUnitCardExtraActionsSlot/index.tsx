import { Slot } from '@openedx/frontend-base';

import type { XBlock } from '@src/data/types';

export const courseOutlineUnitCardExtraActionsSlotId =
  'org.openedx.frontend.slot.authoring.outlineUnitCardExtraActions.v1';

export interface CourseOutlineUnitCardExtraActionsSlotProps {
  unit: XBlock;
  subsection: XBlock;
  section: XBlock;
}

const CourseOutlineUnitCardExtraActionsSlot = ({
  unit,
  subsection,
  section,
}: CourseOutlineUnitCardExtraActionsSlotProps) => (
  <Slot id={courseOutlineUnitCardExtraActionsSlotId} unit={unit} subsection={subsection} section={section} />
);

export default CourseOutlineUnitCardExtraActionsSlot;
