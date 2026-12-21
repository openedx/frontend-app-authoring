import { getSiteConfig, validatePermissions } from '@openedx/frontend-base';
import { PermissionValidationAnswer, PermissionValidationQuery } from '@src/authz/types';

export const getAuthzApiUrl = (path: string) => `${getSiteConfig().cmsBaseUrl}/api/authz/${path || ''}`;

/**
 * Ask Studio's authz API which of the queried permissions the current user has. A key the response leaves out is
 * `false`.
 *
 * frontend-base's `validatePermissions()` does the work. Authoring asks Studio, not the LMS (frontend-base's default).
 */
export const validateUserPermissions = async (
  query: PermissionValidationQuery,
): Promise<PermissionValidationAnswer> => validatePermissions(getSiteConfig().cmsBaseUrl ?? '', query);
