import { useIntl } from '@openedx/frontend-base';

import { ContextBarMenu } from '@src/generic/context-bar';

import { useToolsMenuItems } from '../../hooks';
import messages from '../../messages';

export const courseBarToolsMenuSlotId = 'org.openedx.frontend.slot.authoring.courseBar.toolsMenu.v1';

export interface CourseBarToolsMenuSlotProps {
  courseId: string;
}

/** The course bar's Tools menu. Its built-in items, those the user may see, are the slot's default content. */
const CourseBarToolsMenuSlot = ({ courseId }: CourseBarToolsMenuSlotProps) => {
  const intl = useIntl();
  const items = useToolsMenuItems(courseId);
  return (
    <ContextBarMenu
      slotId={courseBarToolsMenuSlotId}
      toggleId="context-bar-tools-menu"
      label={intl.formatMessage(messages['header.links.tools'])}
      items={items}
      slotProps={{ courseId }}
    />
  );
};

export default CourseBarToolsMenuSlot;
