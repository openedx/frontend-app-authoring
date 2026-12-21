import { camelCaseObject, getAuthenticatedHttpClient, getSiteConfig } from '@openedx/frontend-base';

const getApiBaseUrl = () => getSiteConfig().cmsBaseUrl;
export const postExportCourseApiUrl = (courseId: string) => new URL(`export/${courseId}`, getApiBaseUrl()).href;
export const getExportStatusApiUrl = (courseId: string) => new URL(`export_status/${courseId}`, getApiBaseUrl()).href;

export interface ExportStatusData {
  exportStatus: number;
  exportOutput?: string; // URL to the exported course file
  exportError?: {
    rawErrorMsg?: string;
    editUnitUrl?: string;
  };
}

export async function startCourseExporting(courseId: string): Promise<ExportStatusData> {
  const { data } = await getAuthenticatedHttpClient()
    .post(postExportCourseApiUrl(courseId));
  return camelCaseObject(data);
}

export async function getExportStatus(courseId: string): Promise<ExportStatusData> {
  const { data } = await getAuthenticatedHttpClient()
    .get(getExportStatusApiUrl(courseId));
  return camelCaseObject(data);
}
