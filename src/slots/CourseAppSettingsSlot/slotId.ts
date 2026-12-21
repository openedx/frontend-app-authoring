// The slot's ID and its widgets' roles, in a module of their own. Every site loads the apps that add settings forms,
// and they import these from here so that they do not load the slot's own code.
export const courseAppSettingsSlotId = 'org.openedx.frontend.slot.authoring.courseAppSettings.v1';

/**
 * The role of the widget that holds the settings form for the course app with this ID. The slot's layout shows the
 * widget whose role matches the slot's course app.
 */
export const courseAppSettingsRole = (courseAppId: string) => (
  `org.openedx.frontend.role.authoring.courseAppSettings.${courseAppId}`
);
