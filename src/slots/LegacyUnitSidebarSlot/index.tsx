import { Slot } from '@openedx/frontend-base';
import type { ReactNode } from 'react';

export const legacyUnitSidebarSlotId = 'org.openedx.frontend.slot.authoring.legacyUnitSidebar.v1';

type XBlock = {
  id: string;
  name: string;
  blockType: string;
};

export interface LegacyUnitSidebarSlotProps {
  blockId: string;
  courseId: string;
  unitTitle: string;
  xBlocks: XBlock[];
  readOnly: boolean;
}

/** The legacy sidebar renders its own sections as the default content, so the slot takes them as `children`. */
const LegacyUnitSidebarSlot = ({
  blockId,
  courseId,
  unitTitle,
  xBlocks,
  readOnly,
  children,
}: LegacyUnitSidebarSlotProps & { children: ReactNode; }) => (
  <Slot
    id={legacyUnitSidebarSlotId}
    blockId={blockId}
    courseId={courseId}
    unitTitle={unitTitle}
    xBlocks={xBlocks}
    readOnly={readOnly}
  >
    {children}
  </Slot>
);

export default LegacyUnitSidebarSlot;
