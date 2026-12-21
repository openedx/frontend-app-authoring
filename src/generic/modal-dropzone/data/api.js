import { camelCaseObject, getAuthenticatedHttpClient } from '@openedx/frontend-base';

import { getCmsBaseUrl } from '@src/urls';

/**
 * The CMS endpoint that takes a course's uploads. It is built relative to `cmsBaseUrl`, so any path in `cmsBaseUrl` is
 * kept, and a trailing slash there makes no difference.
 */
export const getUploadAssetsUrl = (courseId) =>
  new URL(
    `assets/${courseId}/`,
    `${getCmsBaseUrl()}/`,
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
