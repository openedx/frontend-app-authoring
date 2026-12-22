import { courseAppSettingsApp } from '@src/pages-and-resources/courseAppSettingsApp';

export const wikiCourseAppId = 'org.openedx.frontend.app.authoring.wikiCourseApp';
export const wikiCourseAppWidgetId = 'org.openedx.frontend.widget.authoring.wikiCourseAppSettings.v1';

/** The wiki's settings: whether it is on, and whether anyone registered may read it. */
const app = courseAppSettingsApp({
  appId: wikiCourseAppId,
  widgetId: wikiCourseAppWidgetId,
  courseAppId: 'wiki',
  load: () => import(/* webpackChunkName: "authoring-course-app-wiki" */ './settings/Settings'),
});

export default app;
