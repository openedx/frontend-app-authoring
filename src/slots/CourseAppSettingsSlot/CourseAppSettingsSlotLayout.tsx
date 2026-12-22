import { useSlotContext, useWidgets } from '@openedx/frontend-base';

import { courseAppSettingsRole } from './slotId';
import type { CourseAppSettingsSlotProps } from './types';

/**
 * Shows the settings of the slot's course app: the widget with its role (`courseAppSettingsRole(courseAppId)`), or the
 * last of them when there are several, so that a widget a site adds takes over from an app's. Otherwise the default
 * content, an alert that there are none to show.
 */
export const CourseAppSettingsSlotLayout = () => {
  const { courseAppId } = useSlotContext() as unknown as CourseAppSettingsSlotProps;
  const widgets = useWidgets();
  const settings = widgets.byRole(courseAppSettingsRole(courseAppId)).slice(-1);
  // eslint-disable-next-line react/jsx-no-useless-fragment
  return <>{settings.length > 0 ? settings : widgets.byId('defaultContent')}</>;
};
