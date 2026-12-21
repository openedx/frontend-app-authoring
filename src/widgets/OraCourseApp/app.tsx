import { courseAppSettingsApp } from '@src/pages-and-resources/courseAppSettingsApp';

export const oraCourseAppId = 'org.openedx.frontend.app.authoring.oraCourseApp';
export const oraCourseAppWidgetId = 'org.openedx.frontend.widget.authoring.oraCourseAppSettings.v1';

/** The open response assessments' settings: whether Flexible Peer Grading is on for the course. */
const app = courseAppSettingsApp({
  appId: oraCourseAppId,
  widgetId: oraCourseAppWidgetId,
  courseAppId: 'ora_settings',
  load: () => import(/* webpackChunkName: "authoring-course-app-ora_settings" */ './settings/Settings'),
});

export default app;
