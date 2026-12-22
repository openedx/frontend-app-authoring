import { Slot } from '@openedx/frontend-base';

import HeaderActions from '@src/course-outline/header-navigations/HeaderActions';
import type { OutlinePageErrors, XBlockActions } from '@src/data/types';

export const outlineHeaderActionsSlotId = 'org.openedx.frontend.slot.authoring.outlineHeaderActions.v1';

export interface OutlineHeaderActionsSlotProps {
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

const OutlineHeaderActionsSlot = ({
  courseId,
  headerNavigationsActions,
  isReIndexShow,
  isSectionsExpanded,
  isDisabledReindexButton,
  hasSections,
  courseActions,
  errors,
  sections,
}: OutlineHeaderActionsSlotProps) => (
  <Slot
    id={outlineHeaderActionsSlotId}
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

export default OutlineHeaderActionsSlot;
