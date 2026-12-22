import { useIntl } from '@openedx/frontend-base';

import { ContextBarMenu } from '@src/generic/context-bar';

import { useSettingMenuItems } from '../../hooks';
import messages from '../../messages';

export const courseBarSettingsMenuSlotId = 'org.openedx.frontend.slot.authoring.courseBar.settingsMenu.v1';

export interface CourseBarSettingsMenuSlotProps {
  courseId: string;
}

/** The course bar's Settings menu. Its built-in items, those the user may see, are the slot's default content. */
const CourseBarSettingsMenuSlot = ({ courseId }: CourseBarSettingsMenuSlotProps) => {
  const intl = useIntl();
  const items = useSettingMenuItems(courseId);
  return (
    <ContextBarMenu
      slotId={courseBarSettingsMenuSlotId}
      toggleId="context-bar-settings-menu"
      label={intl.formatMessage(messages['header.links.settings'])}
      items={items}
      slotProps={{ courseId }}
    />
  );
};

export default CourseBarSettingsMenuSlot;
