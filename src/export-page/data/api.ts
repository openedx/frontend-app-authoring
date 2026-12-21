import { camelCaseObject, getAuthenticatedHttpClient } from '@openedx/frontend-base';

import { getCmsBaseUrl } from '@src/urls';

export const postExportCourseApiUrl = (courseId: string) => `${getCmsBaseUrl()}/export/${courseId}`;
export const getExportStatusApiUrl = (courseId: string) => `${getCmsBaseUrl()}/export_status/${courseId}`;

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
