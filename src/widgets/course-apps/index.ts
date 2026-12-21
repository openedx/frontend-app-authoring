import type { ComponentType } from 'react';

/**
 * The settings UIs of the course apps on the Pages & Resources page, by the app ID the backend sends.
 *
 * This is a holding position: the course apps used to be separate npm packages loaded by a templated dynamic import,
 * which a frontend-base library cannot do. They are to become widget apps in a slot (stage 5 of the frontend-base
 * conversion, openedx/frontend-app-authoring#3399), and this map goes away then.
 *
 * The paths inside `import()` stay relative: the build's alias rewriting does not reach into dynamic imports.
 */
export type CourseAppSettingsComponent = ComponentType<{ onClose: () => void; }>;

type CourseAppSettingsLoader = () => Promise<{ default: CourseAppSettingsComponent; }>;

export const courseAppSettings: Record<string, CourseAppSettingsLoader> = {
  calculator: () => import(/* webpackChunkName: "authoring-course-app-calculator" */ './calculator/Settings'),
  dates: () => import(/* webpackChunkName: "authoring-course-app-dates" */ './dates/Settings'),
  edxnotes: () => import(/* webpackChunkName: "authoring-course-app-edxnotes" */ './edxnotes/Settings'),
  learning_assistant: () =>
    import(/* webpackChunkName: "authoring-course-app-learning_assistant" */ './learning_assistant/Settings'),
  live: () => import(/* webpackChunkName: "authoring-course-app-live" */ './live/Settings'),
  ora_settings: () => import(/* webpackChunkName: "authoring-course-app-ora_settings" */ './ora_settings/Settings'),
  proctoring: () => import(/* webpackChunkName: "authoring-course-app-proctoring" */ './proctoring/Settings'),
  progress: () => import(/* webpackChunkName: "authoring-course-app-progress" */ './progress/Settings'),
  teams: () => import(/* webpackChunkName: "authoring-course-app-teams" */ './teams/Settings'),
  wiki: () => import(/* webpackChunkName: "authoring-course-app-wiki" */ './wiki/Settings'),
  xpert_unit_summary: () =>
    import(/* webpackChunkName: "authoring-course-app-xpert_unit_summary" */ './xpert_unit_summary/Settings'),
};

/**
 * Loads the settings UI of the course app with this ID. Rejects, as an unresolvable package import did before, when
 * there is none.
 */
export const loadCourseAppSettings = (appId: string): Promise<{ default: CourseAppSettingsComponent; }> => {
  if (!Object.prototype.hasOwnProperty.call(courseAppSettings, appId)) {
    return Promise.reject(new Error(`No settings UI for the course app "${appId}"`));
  }
  return courseAppSettings[appId]();
};
