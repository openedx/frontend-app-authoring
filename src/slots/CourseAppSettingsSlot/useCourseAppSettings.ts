import { useCallback, useMemo } from 'react';
import { useWidgetsForId } from '@openedx/frontend-base';

import { courseAppSettingsRole, courseAppSettingsSlotId } from './slotId';

/**
 * Which course apps have a settings form in this site, for code outside the slot. The Pages & Resources page uses it
 * to decide whether to show a course app's settings button.
 *
 * A course app has a settings form when the slot currently has a widget with its role
 * (`courseAppSettingsRole(courseAppId)`). So if a site removes that widget, the course app's card just has no settings
 * button.
 */
export const useCourseAppSettings = () => {
  const { identified } = useWidgetsForId(courseAppSettingsSlotId);
  const roles = useMemo(() => new Set(identified.map(({ role }) => role)), [identified]);

  /** Whether the course app with this ID has a settings widget. */
  const hasSettings = useCallback(
    (courseAppId: string): boolean => roles.has(courseAppSettingsRole(courseAppId)),
    [roles],
  );

  return useMemo(() => ({ hasSettings }), [hasSettings]);
};
