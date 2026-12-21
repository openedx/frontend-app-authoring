import { courseAppSettingsApp } from '@src/pages-and-resources/courseAppSettingsApp';

export const teamsCourseAppId = 'org.openedx.frontend.app.authoring.teamsCourseApp';
export const teamsCourseAppWidgetId = 'org.openedx.frontend.widget.authoring.teamsCourseAppSettings.v1';

/** The teams' settings: whether they are on, the team size, and the groups learners form teams in. */
const app = courseAppSettingsApp({
  appId: teamsCourseAppId,
  widgetId: teamsCourseAppWidgetId,
  courseAppId: 'teams',
  load: () => import(/* webpackChunkName: "authoring-course-app-teams" */ './settings/Settings'),
});

export default app;
