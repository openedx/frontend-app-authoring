import { camelCaseObject, getAuthenticatedHttpClient, getSiteConfig } from '@openedx/frontend-base';

export const getUploadAssetsUrl = (courseId) =>
  new URL(
    `/assets/${courseId}/`,
    getSiteConfig().cmsBaseUrl,
  );

/**
 * Upload assets.
 * @param {string} courseId
 * @param {FormData} fileData
 * @param {function} onUploadProgress
 * @returns {Promise<Object>}
 */
export async function uploadAssets(courseId, fileData, onUploadProgress) {
  const config = {
    onUploadProgress,
  };

  const { data } = await getAuthenticatedHttpClient()
    .post(
      getUploadAssetsUrl(courseId).href,
      fileData,
      config,
    );

  return camelCaseObject(data);
}
