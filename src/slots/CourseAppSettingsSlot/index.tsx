import { Slot } from '@openedx/frontend-base';

import CourseAppSettingsError from '@src/pages-and-resources/CourseAppSettingsError';

import { CourseAppSettingsSlotLayout } from './CourseAppSettingsSlotLayout';
import { courseAppSettingsRole, courseAppSettingsSlotId } from './slotId';
import type { CourseAppSettingsSlotProps } from './types';

export { courseAppSettingsRole, courseAppSettingsSlotId };
export type { CourseAppSettingsSlotProps };
export { useCourseAppSettings } from './useCourseAppSettings';
export { CourseAppSettingsSlotLayout };

/**
 * A course app's settings. Each course app's settings are a widget whose role (`courseAppSettingsRole(courseAppId)`)
 * says which course app they are for; the layout shows the one for `courseAppId`. Without one, the default content is
 * an alert that the settings could not be loaded.
 *
 * Rendered by the Pages & Resources page's settings panel, `pages-and-resources/:appId/settings`, inside the page's
 * context. Kept free of the settings' code, which loads with each widget.
 */
const CourseAppSettingsSlot = ({ courseAppId, courseId, onClose }: CourseAppSettingsSlotProps) => (
  <Slot
    id={courseAppSettingsSlotId}
    layout={CourseAppSettingsSlotLayout}
    courseAppId={courseAppId}
    courseId={courseId}
    onClose={onClose}
  >
    <CourseAppSettingsError />
  </Slot>
);

export default CourseAppSettingsSlot;
