import { courseAppSettingsApp } from '@src/pages-and-resources/courseAppSettingsApp';

export const xpertUnitSummaryCourseAppId = 'org.openedx.frontend.app.authoring.xpertUnitSummaryCourseApp';
export const xpertUnitSummaryCourseAppWidgetId =
  'org.openedx.frontend.widget.authoring.xpertUnitSummaryCourseAppSettings.v1';

/** The Xpert unit summaries' settings: whether they are on, and whether every unit gets them. Not inserted by default. */
const app = courseAppSettingsApp({
  appId: xpertUnitSummaryCourseAppId,
  widgetId: xpertUnitSummaryCourseAppWidgetId,
  courseAppId: 'xpert_unit_summary',
  load: () => import(/* webpackChunkName: "authoring-course-app-xpert_unit_summary" */ './settings/Settings'),
});

export default app;
