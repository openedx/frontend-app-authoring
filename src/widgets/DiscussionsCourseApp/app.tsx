import { courseAppSettingsApp } from '@src/pages-and-resources/courseAppSettingsApp';

export const discussionsCourseAppId = 'org.openedx.frontend.app.authoring.discussionsCourseApp';
export const discussionsCourseAppWidgetId = 'org.openedx.frontend.widget.authoring.discussionsCourseAppSettings.v1';

/**
 * The discussions' settings: which provider the course's discussions use (the Open edX forum or an LTI tool), and that
 * provider's settings.
 */
const app = courseAppSettingsApp({
  appId: discussionsCourseAppId,
  widgetId: discussionsCourseAppWidgetId,
  courseAppId: 'discussion',
  load: () => import(/* webpackChunkName: "authoring-course-app-discussion" */ './settings/DiscussionsSettings'),
});

export default app;
