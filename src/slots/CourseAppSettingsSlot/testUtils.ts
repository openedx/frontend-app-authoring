// `@src/slots` here is `src/slots.tsx` (the slot operations Authoring adds), not the `src/slots/` directory.
import { courseAppSettingsApps } from '@src/slots';
import { addTestApp } from '@src/testUtils';

/**
 * Adds the settings forms of Authoring's course apps to the site config, for the current test only. A site gets them
 * from Authoring's slot operations, but the test site's Authoring app has none. Call this in the body or a
 * `beforeEach` of a test that opens a course app's settings or shows its settings button.
 */
export const addCourseAppSettingsApps = () => {
  courseAppSettingsApps.forEach((app) => addTestApp(app));
};
