// `src/slots.tsx`, the operations Authoring adds, rather than the `src/slots/` directory.
import { courseAppSettingsApps } from '@src/slots';
import { addTestApp } from '@src/testUtils';

/**
 * Adds the settings of Authoring's course apps to the site config for the current test only, as Authoring does in a
 * site: the test site's Authoring app has no slot operations. A test that opens a course app's settings, or shows its
 * settings button, calls this in its body or a `beforeEach`.
 */
export const addCourseAppSettingsApps = () => {
  courseAppSettingsApps.forEach((app) => addTestApp(app));
};
