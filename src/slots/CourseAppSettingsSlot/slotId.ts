// The slot's ID and its widgets' roles, alone in a module of their own: the course apps' settings apps, which every
// site loads, add their widgets by them, without loading the host's code.
export const courseAppSettingsSlotId = 'org.openedx.frontend.slot.authoring.courseAppSettings.v1';

/**
 * The role of the widget that holds the settings of the course app with this ID, in the course app settings slot. The
 * slot's layout shows the widget with the role for the slot's course app.
 */
export const courseAppSettingsRole = (courseAppId: string) => (
  `org.openedx.frontend.role.authoring.courseAppSettings.${courseAppId}`
);
