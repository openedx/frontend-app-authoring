import { courseAppSettingsApp } from '@src/pages-and-resources/courseAppSettingsApp';

export const liveCourseAppId = 'org.openedx.frontend.app.authoring.liveCourseApp';
export const liveCourseAppWidgetId = 'org.openedx.frontend.widget.authoring.liveCourseAppSettings.v1';

/** The live classes' settings: whether they are on, and the video conferencing tool and its LTI credentials. */
const app = courseAppSettingsApp({
  appId: liveCourseAppId,
  widgetId: liveCourseAppWidgetId,
  courseAppId: 'live',
  load: () => import(/* webpackChunkName: "authoring-course-app-live" */ './settings/Settings'),
});

export default app;
