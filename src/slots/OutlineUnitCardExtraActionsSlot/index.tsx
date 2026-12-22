import { Slot } from '@openedx/frontend-base';

import type { XBlock } from '@src/data/types';

export const outlineUnitCardExtraActionsSlotId = 'org.openedx.frontend.slot.authoring.outlineUnitCardExtraActions.v1';

export interface OutlineUnitCardExtraActionsSlotProps {
  courseId: string;
  unit: XBlock;
  subsection: XBlock;
  section: XBlock;
}

const OutlineUnitCardExtraActionsSlot = ({
  courseId,
  unit,
  subsection,
  section,
}: OutlineUnitCardExtraActionsSlotProps) => (
  <Slot
    id={outlineUnitCardExtraActionsSlotId}
    courseId={courseId}
    unit={unit}
    subsection={subsection}
    section={section}
  />
);

export default OutlineUnitCardExtraActionsSlot;
