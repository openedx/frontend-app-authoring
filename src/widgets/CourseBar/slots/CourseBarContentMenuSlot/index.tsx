import { useIntl } from '@openedx/frontend-base';

import { ContextBarMenu } from '@src/generic/context-bar';

import { useContentMenuItems } from '../../hooks';
import messages from '../../messages';

export const courseBarContentMenuSlotId = 'org.openedx.frontend.slot.authoring.courseBar.contentMenu.v1';

export interface CourseBarContentMenuSlotProps {
  courseId: string;
}

/** The course bar's Content menu. Its built-in items, those the user may see, are the slot's default content. */
const CourseBarContentMenuSlot = ({ courseId }: CourseBarContentMenuSlotProps) => {
  const intl = useIntl();
  const items = useContentMenuItems(courseId);
  return (
    <ContextBarMenu
      slotId={courseBarContentMenuSlotId}
      toggleId="context-bar-content-menu"
      label={intl.formatMessage(messages['header.links.content'])}
      items={items}
      slotProps={{ courseId }}
    />
  );
};

export default CourseBarContentMenuSlot;
