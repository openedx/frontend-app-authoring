import { getActiveRoles, getProvidesAsStrings, providesChromelessRolesId } from '@openedx/frontend-base';

import { authoringEditorRole, authoringEmbedRole, authoringRole } from './constants';

/**
 * The route roles on which the Studio chrome shows: the Studio header's logo, tabs and help button. Any app can put
 * its own pages inside Studio by listing their roles under this key, without importing anything from Authoring:
 *
 * ```
 * provides: {
 *   'org.openedx.frontend.provides.authoring.studioRoles.v1': ['org.openedx.frontend.role.adminConsole'],
 * }
 * ```
 */
export const providesStudioRolesId = 'org.openedx.frontend.provides.authoring.studioRoles.v1';

/** Whether a role that any app lists under `providesStudioRolesId` is active. */
export const isStudioRoute = (): boolean => {
  const activeRoles = getActiveRoles();
  return getProvidesAsStrings(providesStudioRolesId).some((role) => activeRoles.includes(role));
};

const provides = {
  // The full-page editors and the pages legacy Studio loads in iframes render without the site's header and footer.
  [providesChromelessRolesId]: [authoringEditorRole, authoringEmbedRole],
  // Every Authoring page shows the Studio chrome.
  [providesStudioRolesId]: [authoringRole],
};

export default provides;
