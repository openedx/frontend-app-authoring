import { Slot } from '@openedx/frontend-base';
import classNames from 'classnames';

import { UnitSidebar } from '@src/course-unit/unit-sidebar/UnitSidebar';
import { isUnitPageNewDesignEnabled } from '@src/course-unit/utils';

export const courseAuthoringUnitSidebarSlotId = 'org.openedx.frontend.slot.authoring.unitSidebar.v1';

type XBlock = {
  id: string;
  name: string;
  blockType: string;
};

export interface CourseAuthoringUnitSidebarSlotProps {
  blockId: string;
  courseId: string;
  unitTitle: string;
  xBlocks: XBlock[];
  readOnly: boolean;
  isUnitVerticalType: boolean;
  isSplitTestType: boolean;
}

const CourseAuthoringUnitSidebarSlot = (
  {
    blockId,
    courseId,
    unitTitle,
    xBlocks,
    readOnly,
    isUnitVerticalType,
    isSplitTestType,
  }: CourseAuthoringUnitSidebarSlotProps,
) => (
  <div
    className={classNames('sidebar-layout__aside', { 'sidebar': isUnitPageNewDesignEnabled() })}
  >
    <Slot
      id={courseAuthoringUnitSidebarSlotId}
      blockId={blockId}
      courseId={courseId}
      unitTitle={unitTitle}
      xBlocks={xBlocks}
      readOnly={readOnly}
      isUnitVerticalType={isUnitVerticalType}
      isSplitTestType={isSplitTestType}
    >
      <UnitSidebar
        legacySidebarProps={{
          unitTitle,
          xBlocks,
          readOnly,
          isUnitVerticalType,
          isSplitTestType,
        }}
      />
    </Slot>
  </div>
);

export default CourseAuthoringUnitSidebarSlot;
