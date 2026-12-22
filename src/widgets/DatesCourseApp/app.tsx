import { courseAppSettingsApp } from '@src/pages-and-resources/courseAppSettingsApp';

export const datesCourseAppId = 'org.openedx.frontend.app.authoring.datesCourseApp';
export const datesCourseAppWidgetId = 'org.openedx.frontend.widget.authoring.datesCourseAppSettings.v1';

/** The dates' settings: whether the Dates tab shows in the course's navigation. */
const app = courseAppSettingsApp({
  appId: datesCourseAppId,
  widgetId: datesCourseAppWidgetId,
  courseAppId: 'dates',
  load: () => import(/* webpackChunkName: "authoring-course-app-dates" */ './settings/Settings'),
});

export default app;
