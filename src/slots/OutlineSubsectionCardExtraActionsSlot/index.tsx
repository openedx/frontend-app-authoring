import { Slot } from '@openedx/frontend-base';

import type { XBlock } from '@src/data/types';

export const outlineSubsectionCardExtraActionsSlotId =
  'org.openedx.frontend.slot.authoring.outlineSubsectionCardExtraActions.v1';

export interface OutlineSubsectionCardExtraActionsSlotProps {
  courseId: string;
  section: XBlock;
  subsection: XBlock;
}

const OutlineSubsectionCardExtraActionsSlot = ({
  courseId,
  subsection,
  section,
}: OutlineSubsectionCardExtraActionsSlotProps) => (
  <Slot
    id={outlineSubsectionCardExtraActionsSlotId}
    courseId={courseId}
    subsection={subsection}
    section={section}
  />
);

export default OutlineSubsectionCardExtraActionsSlot;
