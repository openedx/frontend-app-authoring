import { Slot } from '@openedx/frontend-base';

import type { XBlock } from '@src/data/types';

export const courseOutlineSubsectionCardExtraActionsSlotId =
  'org.openedx.frontend.slot.authoring.outlineSubsectionCardExtraActions.v1';

export interface CourseOutlineSubsectionCardExtraActionsSlotProps {
  courseId: string;
  section: XBlock;
  subsection: XBlock;
}

const CourseOutlineSubsectionCardExtraActionsSlot = ({
  courseId,
  subsection,
  section,
}: CourseOutlineSubsectionCardExtraActionsSlotProps) => (
  <Slot
    id={courseOutlineSubsectionCardExtraActionsSlotId}
    courseId={courseId}
    subsection={subsection}
    section={section}
  />
);

export default CourseOutlineSubsectionCardExtraActionsSlot;
