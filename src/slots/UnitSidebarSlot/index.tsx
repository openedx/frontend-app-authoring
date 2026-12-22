import { Slot, useSlotContext } from '@openedx/frontend-base';

import LegacySidebar, { type XBlock } from '@src/course-unit/legacy-sidebar';
import { isUnitPageNewDesignEnabled } from '@src/course-unit/utils';
import { SidebarSlotLayout } from '@src/generic/sidebar/SidebarSlotLayout';

import { unitSidebarSlotId } from './slotId';

export { unitSidebarSlotId };

export interface UnitSidebarSlotProps {
  blockId: string;
  courseId: string;
  unitTitle: string;
  xBlocks: XBlock[];
  readOnly: boolean;
  isUnitVerticalType: boolean;
  isSplitTestType: boolean;
}

/** The slot's default layout when the unit page's new design is off: the legacy sidebar, which has no pages. */
const LegacySidebarSlotLayout = () => {
  const {
    unitTitle,
    xBlocks,
    readOnly,
    isUnitVerticalType,
    isSplitTestType,
  } = useSlotContext() as unknown as UnitSidebarSlotProps;
  return (
    <div className="sidebar-layout__aside">
      <LegacySidebar
        unitTitle={unitTitle}
        xBlocks={xBlocks}
        readOnly={readOnly}
        isUnitVerticalType={isUnitVerticalType}
        isSplitTestType={isSplitTestType}
      />
    </div>
  );
};

/**
 * The sidebar beside the unit's content. It has no default content. With the unit page's new design, its pages are
 * widgets that the unit sidebar app adds (`src/widgets/UnitSidebar/app.tsx`). The layout shows them as a sidebar
 * column, drawn only when there is a page. The current page and its state come from `UnitSidebarProvider`, which wraps
 * the unit page. Without the new design, the layout is the legacy sidebar. This module does not import the pages'
 * code, which loads with each page.
 */
const UnitSidebarSlot = ({
  blockId,
  courseId,
  unitTitle,
  xBlocks,
  readOnly,
  isUnitVerticalType,
  isSplitTestType,
}: UnitSidebarSlotProps) => {
  const isNewDesign = isUnitPageNewDesignEnabled();
  return (
    <Slot
      id={unitSidebarSlotId}
      layout={isNewDesign ? SidebarSlotLayout : LegacySidebarSlotLayout}
      blockId={blockId}
      courseId={courseId}
      unitTitle={unitTitle}
      xBlocks={xBlocks}
      readOnly={readOnly}
      isUnitVerticalType={isUnitVerticalType}
      isSplitTestType={isSplitTestType}
    />
  );
};

export default UnitSidebarSlot;
