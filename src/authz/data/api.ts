import { validatePermissions } from '@openedx/frontend-base';
import { PermissionValidationAnswer, PermissionValidationQuery } from '@src/authz/types';
import { getCmsBaseUrl, getCmsUrl } from '@src/urls';

export const getAuthzApiUrl = (path: string) => getCmsUrl(`api/authz/${path || ''}`);

/**
 * Ask Studio's authz API which of the queried permissions the current user has. A key the response leaves out is
 * `false`.
 *
 * frontend-base's `validatePermissions()` does the work. Authoring asks Studio, not the LMS (frontend-base's default).
 */
export const validateUserPermissions = async (
  query: PermissionValidationQuery,
): Promise<PermissionValidationAnswer> => validatePermissions(getCmsBaseUrl(), query);
