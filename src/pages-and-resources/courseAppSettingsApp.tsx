import {
  lazy,
  type ReactNode,
  Suspense,
  useMemo,
} from 'react';
import { type App, WidgetOperationTypes } from '@openedx/frontend-base';

import { courseAppSettingsRole, courseAppSettingsSlotId } from '@src/slots/CourseAppSettingsSlot/slotId';
import type { CourseAppSettingsSlotProps } from '@src/slots/CourseAppSettingsSlot/types';

export interface CourseAppSettingsAppOptions {
  appId: string;
  widgetId: string;
  /**
   * The course app the settings are for: its ID as the backend sends it, such as `calculator` or `ora_settings`. The
   * widget gets its role, `courseAppSettingsRole(courseAppId)`.
   */
  courseAppId: string;
  /**
   * Loads the settings' code: a dynamic `import()` of a module whose default export is the settings, a function
   * component. It gets the slot's props (`CourseAppSettingsSlotProps`), and may declare only some of them. (A function
   * type, as `ComponentType<CourseAppSettingsSlotProps>` would refuse an `FC` that declares fewer, over its
   * `propTypes`.)
   */
  load: () => Promise<{ default: (props: CourseAppSettingsSlotProps) => ReactNode; }>;
}

/**
 * An app that adds a course app's settings to the course app settings slot, with the role that says which course app
 * they are for. Authoring's own course apps' settings are such apps, and so can the settings of another package's
 * course app be.
 *
 * Every site loads these apps, so the settings' code loads only when they first show: they are a `lazy()` component,
 * in a chunk of their own. They get the slot's props. If their code fails to load, the error is logged and an alert
 * shows in their place, as for a course app with no settings, and the next time they open, loading is tried again.
 */
export const courseAppSettingsApp = ({
  appId,
  widgetId,
  courseAppId,
  load,
}: CourseAppSettingsAppOptions): App => {
  const CourseAppSettings = ({ courseAppId: settingsAppId, courseId, onClose }: CourseAppSettingsSlotProps) => {
    // One per opening, so that a load that failed is tried again the next time.
    const Settings = useMemo(() =>
      lazy(() =>
        load().catch((error) => {
          console.trace(error); // eslint-disable-line no-console
          return import(/* webpackChunkName: "authoring-pages-resources" */ './CourseAppSettingsError');
        })
      ), []);
    return (
      <Suspense fallback="...">
        <Settings courseAppId={settingsAppId} courseId={courseId} onClose={onClose} />
      </Suspense>
    );
  };
  return {
    appId,
    slots: [{
      slotId: courseAppSettingsSlotId,
      id: widgetId,
      role: courseAppSettingsRole(courseAppId),
      op: WidgetOperationTypes.APPEND,
      component: CourseAppSettings,
    }],
  };
};
