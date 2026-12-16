import { camelCaseObject, ensureConfig, getConfig } from '@edx/frontend-platform';
import { getAuthenticatedHttpClient } from '@edx/frontend-platform/auth';

import saveAs from 'file-saver';

import type { RawFile } from './utils';

ensureConfig([
  'STUDIO_BASE_URL',
], 'Course Apps API service');

export const getApiBaseUrl = () => getConfig().STUDIO_BASE_URL;
export const getAssetsUrl = (courseId: string) => `${getApiBaseUrl()}/assets/${courseId}/`;
export const getFileUploadChecksUrl = (courseId: string) =>
  `${getApiBaseUrl()}/api/authoring/v1/courses/${courseId}/file_upload_checks/`;

/** The number of assets Studio returns per page. */
export const ASSETS_PAGE_SIZE = 50;

export interface AssetsResponse {
  assets: RawFile[];
  totalCount: number;
}

export interface AssetUsageLocation {
  displayLocation: string;
  url: string;
}

/** A table row as the shared file table hands it to the download handler. */
export interface DownloadRow {
  original?: {
    id: string;
    displayName: string;
  };
}

/**
 * Fetches one page of the course's assets. Pages are numbered from 0.
 */
export async function getAssets(courseId: string, page?: number): Promise<AssetsResponse> {
  const nextPage = page || 0;
  const { data } = await getAuthenticatedHttpClient()
    .get(`${getAssetsUrl(courseId)}?page=${nextPage}`);
  return camelCaseObject(data);
}

/** What would happen if a file was uploaded to the course. */
export interface FileUploadCheck {
  fileName: string;
  /** The key (ID) that the uploaded file will have. Different file names can have the same key. */
  assetKey: string;
  /** The display name of the file that the upload would replace, or null if it wouldn't replace any. */
  existingDisplayName: string | null;
}

/**
 * Checks which of the course's files would be replaced by uploading files with the given names.
 * @returns the results, in the same order as `fileNames`
 */
export async function checkFileUploads(courseId: string, fileNames: string[]): Promise<FileUploadCheck[]> {
  const { data } = await getAuthenticatedHttpClient()
    .post(getFileUploadChecksUrl(courseId), { file_names: fileNames });
  return camelCaseObject(data).files;
}

/**
 * Downloads the selected assets: a single file as is, several as one zip file.
 * @returns the error messages for the files that could not be downloaded
 */
export async function getDownload(selectedRows: DownloadRow[] | null, courseId: string): Promise<string[]> {
  const downloadErrors: string[] = [];
  if (selectedRows && selectedRows.length > 1) {
    // Don't import JSZip until/unless we need it, to bundle multiple files into one download.
    // This helps keep the main Authoring MFE bundle size smaller.
    const JSZip = (await import('jszip')).default;
    const zip = new JSZip();
    const date = new Date().toString();
    const folder = zip.folder(`${courseId}-assets-${date}`);
    const assetNames: string[] = [];
    const assetFetcher = await Promise.allSettled(
      selectedRows.map(async (row) => {
        const asset = row?.original;
        try {
          assetNames.push(asset!.displayName);
          const res = await fetch(`${getApiBaseUrl()}/${asset!.id}`);
          if (!res.ok) {
            throw new Error();
          }
          return await res.blob();
        } catch {
          downloadErrors.push(`Failed to download ${asset?.displayName}.`);
          return null;
        }
      }),
    );
    const definedAssets = assetFetcher.filter(
      (asset): asset is PromiseFulfilledResult<Blob> => asset.status === 'fulfilled' && asset.value !== null,
    );
    if (definedAssets.length > 0) {
      definedAssets.forEach((assetBlob, index) => {
        folder?.file(assetNames[index], assetBlob.value);
      });
      await zip.generateAsync({ type: 'blob' }).then(content => {
        saveAs(content, `${courseId}-assets-${date}.zip`);
      });
    }
  } else if (selectedRows?.length === 1) {
    const asset = selectedRows[0].original;
    try {
      saveAs(`${getApiBaseUrl()}/${asset!.id}`, asset!.displayName);
    } catch {
      downloadErrors.push(`Failed to download ${asset?.displayName}.`);
    }
  } else {
    downloadErrors.push('No files were selected to download');
  }
  return downloadErrors;
}

/**
 * Fetches where an asset is used in the course.
 */
export async function getAssetUsagePaths({ courseId, assetId }: {
  courseId: string;
  assetId: string;
}): Promise<AssetUsageLocation[]> {
  const { data } = await getAuthenticatedHttpClient()
    .get(`${getAssetsUrl(courseId)}${assetId}/usage`);
  const { usage_locations: usageLocations } = data;
  return camelCaseObject(usageLocations[assetId] ?? []);
}

/**
 * Deletes an asset from the course.
 */
export async function deleteAsset(courseId: string, assetId: string): Promise<void> {
  await getAuthenticatedHttpClient()
    .delete(`${getAssetsUrl(courseId)}${assetId}`);
}

/**
 * Uploads a file to the course's assets.
 */
export async function addAsset(courseId: string, file: File): Promise<{ asset: RawFile; }> {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await getAuthenticatedHttpClient()
    .post(getAssetsUrl(courseId), formData);
  return camelCaseObject(data);
}

/**
 * Updates the locked attribute of an asset.
 */
export async function updateLockStatus({ assetId, courseId, locked }: {
  assetId: string;
  courseId: string;
  locked: boolean;
}) {
  const { data } = await getAuthenticatedHttpClient()
    .put(`${getAssetsUrl(courseId)}${assetId}`, {
      locked,
    });
  return camelCaseObject(data);
}
