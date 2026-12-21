import { Slot } from '@openedx/frontend-base';

import type { XBlock } from '@src/data/types';

export const courseOutlineSubsectionCardExtraActionsSlotId =
  'org.openedx.frontend.slot.authoring.outlineSubsectionCardExtraActions.v1';

export interface CourseOutlineSubsectionCardExtraActionsSlotProps {
  section: XBlock;
  subsection: XBlock;
}

const CourseOutlineSubsectionCardExtraActionsSlot = ({
  subsection,
  section,
}: CourseOutlineSubsectionCardExtraActionsSlotProps) => (
  <Slot id={courseOutlineSubsectionCardExtraActionsSlotId} subsection={subsection} section={section} />
);

export default CourseOutlineSubsectionCardExtraActionsSlot;
