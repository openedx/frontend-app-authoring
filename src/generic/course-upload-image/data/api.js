import { camelCaseObject, getAuthenticatedHttpClient, getSiteConfig } from '@openedx/frontend-base';

export const getUploadAssetsUrl = (courseId) =>
  new URL(
    `/assets/${courseId}/`,
    getSiteConfig().cmsBaseUrl,
  );

/**
 * Upload assets.
 * @param {string} courseId
 * @param {binary} formData
 * @returns {Promise<Object>}
 */
export async function uploadAssets(courseId, fileData) {
  const { data } = await getAuthenticatedHttpClient().post(
    `${getUploadAssetsUrl(courseId).href}`,
    fileData,
  );
  return camelCaseObject(data);
}
