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
   * The ID of the course app the settings form is for, as the backend sends it, such as `calculator` or
   * `ora_settings`. The widget's role is `courseAppSettingsRole(courseAppId)`.
   */
  courseAppId: string;
  /**
   * Loads the settings form's code: a dynamic `import()` of a module whose default export is a function component.
   * The component gets the slot's props (`CourseAppSettingsSlotProps`) and may declare only some of them. That is why
   * this is a plain function type. `ComponentType<CourseAppSettingsSlotProps>` would reject an `FC` that declares
   * fewer props, because of its `propTypes`.
   */
  load: () => Promise<{ default: (props: CourseAppSettingsSlotProps) => ReactNode; }>;
}

/**
 * Makes an app that adds one course app's settings form to the settings slot. The widget's role says which course
 * app the form is for. Authoring's own settings forms are built this way, and another package can do the same.
 *
 * Every site loads these apps, so the form's code loads only when the form first shows. It is a `lazy()` component in
 * a chunk of its own. If the code fails to load, the error is logged and the same alert shows as for a course app with
 * no settings form. The next time the settings open, loading is tried again.
 */
export const courseAppSettingsApp = ({
  appId,
  widgetId,
  courseAppId,
  load,
}: CourseAppSettingsAppOptions): App => {
  const CourseAppSettings = ({ courseAppId: settingsAppId, courseId, onClose }: CourseAppSettingsSlotProps) => {
    // A new lazy component each time the settings open, so a failed load is tried again.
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
