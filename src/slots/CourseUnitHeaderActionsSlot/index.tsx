import { Slot } from '@openedx/frontend-base';

import HeaderNavigations, {
  HeaderNavigationActions,
} from '@src/course-unit/header-navigations/HeaderNavigations';
import { COURSE_BLOCK_NAMES } from '@src/constants';

export const courseUnitHeaderActionsSlotId = 'org.openedx.frontend.slot.authoring.unitHeaderActions.v1';

export interface CourseUnitHeaderActionsSlotProps {
  courseId: string;
  headerNavigationsActions: HeaderNavigationActions;
  category: string;
  unitTitle: string;
  isUnitVerticalType: boolean;
  verticalBlocks: {
    id: string;
    blockId: string;
    name: string;
    blockType: string;
  }[];
  isPublished: boolean;
}

const CourseUnitHeaderActionsSlot = ({
  courseId,
  headerNavigationsActions,
  category,
  unitTitle,
  verticalBlocks,
  isPublished,
}: Omit<CourseUnitHeaderActionsSlotProps, 'isUnitVerticalType'>) => {
  const isUnitVerticalType = category === COURSE_BLOCK_NAMES.vertical.id;
  return (
    <Slot
      id={courseUnitHeaderActionsSlotId}
      courseId={courseId}
      headerNavigationsActions={headerNavigationsActions}
      category={category}
      unitTitle={unitTitle}
      isUnitVerticalType={isUnitVerticalType}
      verticalBlocks={verticalBlocks}
      isPublished={isPublished}
    >
      <HeaderNavigations
        headerNavigationsActions={headerNavigationsActions}
        category={category}
        isPublished={isPublished}
      />
    </Slot>
  );
};

export default CourseUnitHeaderActionsSlot;
