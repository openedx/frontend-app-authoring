import { resolveRouteByRole } from '@openedx/frontend-base';

import { adminConsoleRole } from '@src/constants';

/**
 * Where the roles and permissions of one course or library are managed: the Admin Console, filtered to that scope.
 * Returns `null` when the site has no Admin Console, meaning no app or external route provides its role.
 *
 * Returns a path in this site when the Admin Console is one of its apps (render it with `getLinkProps()`), and a full
 * URL otherwise.
 */
export const getAdminConsoleScopeUrl = (scope: string): string | null => {
  const adminConsole = resolveRouteByRole(adminConsoleRole);
  return adminConsole ? `${adminConsole.url}?scope=${encodeURIComponent(scope)}` : null;
};
