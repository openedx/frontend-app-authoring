import { courseAppSettingsApp } from '@src/pages-and-resources/courseAppSettingsApp';

export const proctoringCourseAppId = 'org.openedx.frontend.app.authoring.proctoringCourseApp';
export const proctoringCourseAppWidgetId = 'org.openedx.frontend.widget.authoring.proctoringCourseAppSettings.v1';

/** The proctored exams' settings: whether they are on, the provider, and the escalation email. */
const app = courseAppSettingsApp({
  appId: proctoringCourseAppId,
  widgetId: proctoringCourseAppWidgetId,
  courseAppId: 'proctoring',
  load: () => import(/* webpackChunkName: "authoring-course-app-proctoring" */ './settings/Settings'),
});

export default app;
