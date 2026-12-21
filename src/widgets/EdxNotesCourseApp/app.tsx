import { courseAppSettingsApp } from '@src/pages-and-resources/courseAppSettingsApp';

export const edxNotesCourseAppId = 'org.openedx.frontend.app.authoring.edxNotesCourseApp';
export const edxNotesCourseAppWidgetId = 'org.openedx.frontend.widget.authoring.edxNotesCourseAppSettings.v1';

/** The notes' settings: whether learners can take notes on the course's content. */
const app = courseAppSettingsApp({
  appId: edxNotesCourseAppId,
  widgetId: edxNotesCourseAppWidgetId,
  courseAppId: 'edxnotes',
  load: () => import(/* webpackChunkName: "authoring-course-app-edxnotes" */ './settings/Settings'),
});

export default app;
