import { getAuthoringConfig } from '@src/config';

// FB-TODO(authz): resolve the adminConsole route role instead of ADMIN_CONSOLE_URL
/**
 * URLs of the admin console MFE, where roles and permissions are managed when authz is enabled.
 *
 * ADMIN_CONSOLE_URL is null when the MFE isn't deployed. Then there is no link to build, and these return null: the
 * callers that offer a legacy in-Studio team UI as an alternative check `isAdminConsoleEnabled()` and offer it
 * instead, and the others render no link.
 */

// FB-TODO(authz): resolve the adminConsole route role instead of ADMIN_CONSOLE_URL
/** Whether the admin console MFE is deployed. */
export const isAdminConsoleEnabled = (): boolean => !!getAuthoringConfig().ADMIN_CONSOLE_URL;

/** "Roles & permissions" home, covering every scope the user can manage. */
export const getAdminConsoleUrl = (): string | null => {
  const baseUrl = getAuthoringConfig().ADMIN_CONSOLE_URL;
  return baseUrl ? `${baseUrl}/authz` : null;
};

/** "Roles & permissions" of a single scope: a course or a library. */
export const getAdminConsoleScopeUrl = (scope: string): string | null => {
  const url = getAdminConsoleUrl();
  return url ? `${url}?scope=${encodeURIComponent(scope)}` : null;
};
