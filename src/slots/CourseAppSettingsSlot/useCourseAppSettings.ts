import { useCallback, useMemo } from 'react';
import { useWidgetsForId } from '@openedx/frontend-base';

import { courseAppSettingsRole, courseAppSettingsSlotId } from './slotId';

/**
 * Which course apps have settings in this site, for code outside the slot: the Pages & Resources page asks before it
 * shows a course app's settings button.
 *
 * A course app has settings when a widget with its role (`courseAppSettingsRole(courseAppId)`) is in the slot now. So a
 * site that removes a course app's settings widget gets the course app's card with no settings button, with no other
 * change.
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
