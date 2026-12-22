import { resolveRouteByRole } from '@openedx/frontend-base';

import { adminConsoleRole } from '@src/constants';

/**
 * Where the roles and permissions of one course or library are managed: the Admin Console, filtered to that scope.
 * `null` when the site has no Admin Console: neither an app nor an external route provides its role.
 *
 * A path in this site when the Admin Console is one of its apps (render it with `getLinkProps()`), a full URL
 * otherwise.
 */
export const getAdminConsoleScopeUrl = (scope: string): string | null => {
  const adminConsole = resolveRouteByRole(adminConsoleRole);
  return adminConsole ? `${adminConsole.url}?scope=${encodeURIComponent(scope)}` : null;
};
