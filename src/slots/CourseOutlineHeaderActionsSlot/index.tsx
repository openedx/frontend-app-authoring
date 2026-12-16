import { Slot } from '@openedx/frontend-base';

import HeaderActions from '@src/course-outline/header-navigations/HeaderActions';
import type { OutlinePageErrors, XBlockActions } from '@src/data/types';

export const courseOutlineHeaderActionsSlotId = 'org.openedx.frontend.slot.authoring.outlineHeaderActions.v1';

export interface CourseOutlineHeaderActionsSlotProps {
  courseId: string;
  isReIndexShow: boolean;
  isSectionsExpanded: boolean;
  isDisabledReindexButton: boolean;
  headerNavigationsActions: {
    handleNewSection: () => void;
    handleReIndex: () => void;
    handleExpandAll: () => void;
    lmsLink: string;
  };
  hasSections: boolean;
  courseActions: XBlockActions;
  errors?: OutlinePageErrors;
  sections: Array<
    ({
      id: string;
      displayName: string;
    })
  >;
}

const CourseOutlineHeaderActionsSlot = ({
  courseId,
  headerNavigationsActions,
  isReIndexShow,
  isSectionsExpanded,
  isDisabledReindexButton,
  hasSections,
  courseActions,
  errors,
  sections,
}: CourseOutlineHeaderActionsSlotProps) => (
  <Slot
    id={courseOutlineHeaderActionsSlotId}
    courseId={courseId}
    isReIndexShow={isReIndexShow}
    isSectionsExpanded={isSectionsExpanded}
    isDisabledReindexButton={isDisabledReindexButton}
    headerNavigationsActions={headerNavigationsActions}
    hasSections={hasSections}
    courseActions={courseActions}
    errors={errors}
    sections={sections}
  >
    <HeaderActions
      courseActions={courseActions}
      headerNavigationsActions={headerNavigationsActions}
      isReIndexShow={isReIndexShow}
      isDisabledReindexButton={isDisabledReindexButton}
      errors={errors}
    />
  </Slot>
);

export default CourseOutlineHeaderActionsSlot;
