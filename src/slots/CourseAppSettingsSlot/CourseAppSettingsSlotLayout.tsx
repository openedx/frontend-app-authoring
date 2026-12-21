import { useSlotContext, useWidgets } from '@openedx/frontend-base';

import { courseAppSettingsRole } from './slotId';
import type { CourseAppSettingsSlotProps } from './types';

/**
 * Shows the settings form for the slot's course app: the widget with the role `courseAppSettingsRole(courseAppId)`.
 * If there are several, the last one wins, so a widget a site adds replaces the one an app added. If there are none,
 * it shows the default content, an error alert.
 */
export const CourseAppSettingsSlotLayout = () => {
  const { courseAppId } = useSlotContext() as unknown as CourseAppSettingsSlotProps;
  const widgets = useWidgets();
  const settings = widgets.byRole(courseAppSettingsRole(courseAppId)).slice(-1);
  // eslint-disable-next-line react/jsx-no-useless-fragment
  return <>{settings.length > 0 ? settings : widgets.byId('defaultContent')}</>;
};
