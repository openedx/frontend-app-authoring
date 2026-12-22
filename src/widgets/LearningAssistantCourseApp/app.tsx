import { courseAppSettingsApp } from '@src/pages-and-resources/courseAppSettingsApp';

export const learningAssistantCourseAppId = 'org.openedx.frontend.app.authoring.learningAssistantCourseApp';
export const learningAssistantCourseAppWidgetId =
  'org.openedx.frontend.widget.authoring.learningAssistantCourseAppSettings.v1';

/** The Learning Assistant's settings: whether the course shares its content with it. Not inserted by default. */
const app = courseAppSettingsApp({
  appId: learningAssistantCourseAppId,
  widgetId: learningAssistantCourseAppWidgetId,
  courseAppId: 'learning_assistant',
  load: () => import(/* webpackChunkName: "authoring-course-app-learning_assistant" */ './settings/Settings'),
});

export default app;
