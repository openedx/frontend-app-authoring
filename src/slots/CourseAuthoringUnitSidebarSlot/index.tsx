import { Slot, useSlotContext } from '@openedx/frontend-base';

import LegacySidebar, { type XBlock } from '@src/course-unit/legacy-sidebar';
import { isUnitPageNewDesignEnabled } from '@src/course-unit/utils';
import { SidebarSlotLayout } from '@src/generic/sidebar/SidebarSlotLayout';

import { courseAuthoringUnitSidebarSlotId } from './slotId';

export { courseAuthoringUnitSidebarSlotId };

export interface CourseAuthoringUnitSidebarSlotProps {
  blockId: string;
  courseId: string;
  unitTitle: string;
  xBlocks: XBlock[];
  readOnly: boolean;
  isUnitVerticalType: boolean;
  isSplitTestType: boolean;
}

/** The slot's default layout where the unit page's new design is off: the legacy sidebar, which has no pages. */
const LegacySidebarSlotLayout = () => {
  const {
    unitTitle,
    xBlocks,
    readOnly,
    isUnitVerticalType,
    isSplitTestType,
  } = useSlotContext() as unknown as CourseAuthoringUnitSidebarSlotProps;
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
 * The sidebar beside the unit's content. It has no default content: with the unit page's new design, its pages are
 * widgets, which the unit sidebar app adds (`src/widgets/UnitSidebar/app.tsx`), and its layout shows them as a
 * sidebar, a column it draws only when there is a page, with the page and its state from `UnitSidebarProvider`, around
 * the unit page. Without the new design, its layout is the legacy sidebar. Kept free of the pages' code, which loads
 * with them.
 */
const CourseAuthoringUnitSidebarSlot = ({
  blockId,
  courseId,
  unitTitle,
  xBlocks,
  readOnly,
  isUnitVerticalType,
  isSplitTestType,
}: CourseAuthoringUnitSidebarSlotProps) => {
  const isNewDesign = isUnitPageNewDesignEnabled();
  return (
    <Slot
      id={courseAuthoringUnitSidebarSlotId}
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

export default CourseAuthoringUnitSidebarSlot;
