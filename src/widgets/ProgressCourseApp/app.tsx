import { courseAppSettingsApp } from '@src/pages-and-resources/courseAppSettingsApp';

export const progressCourseAppId = 'org.openedx.frontend.app.authoring.progressCourseApp';
export const progressCourseAppWidgetId = 'org.openedx.frontend.widget.authoring.progressCourseAppSettings.v1';

/** The progress tab's settings: whether it shows, and whether it shows the progress graph. */
const app = courseAppSettingsApp({
  appId: progressCourseAppId,
  widgetId: progressCourseAppWidgetId,
  courseAppId: 'progress',
  load: () => import(/* webpackChunkName: "authoring-course-app-progress" */ './settings/Settings'),
});

export default app;
