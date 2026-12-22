import { camelCaseObject, getAuthenticatedHttpClient } from '@openedx/frontend-base';

import { getCmsBaseUrl } from '@src/urls';

/**
 * The CMS endpoint that takes a course's uploads. Built relative to `cmsBaseUrl`, so a path in it is kept, and a
 * trailing slash in it changes nothing.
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
