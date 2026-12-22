import { courseAppSettingsApp } from '@src/pages-and-resources/courseAppSettingsApp';

export const calculatorCourseAppId = 'org.openedx.frontend.app.authoring.calculatorCourseApp';
export const calculatorCourseAppWidgetId = 'org.openedx.frontend.widget.authoring.calculatorCourseAppSettings.v1';

/** The calculator's settings: whether it shows on the course's pages. */
const app = courseAppSettingsApp({
  appId: calculatorCourseAppId,
  widgetId: calculatorCourseAppWidgetId,
  courseAppId: 'calculator',
  load: () => import(/* webpackChunkName: "authoring-course-app-calculator" */ './settings/Settings'),
});

export default app;
