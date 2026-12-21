import { camelCaseObject, getAuthenticatedHttpClient, getSiteConfig } from '@openedx/frontend-base';

const getApiBaseUrl = () => getSiteConfig().cmsBaseUrl;
export const getProctoringErrorsApiUrl = () => `${getApiBaseUrl()}/api/contentstore/v1/proctoring_errors/`;

export interface ProctoringExamErrors {
  mfeProctoredExamSettingsUrl: string;
  proctoringErrors: {
    key: string;
    message: string;
    model: Record<string, any>;
  }[];
}

/**
 * Gets proctoring exam errors and the link to the proctored exam settings page.
 */
export async function getProctoringExamErrors(courseId: string): Promise<ProctoringExamErrors> {
  const { data } = await getAuthenticatedHttpClient().get(`${getProctoringErrorsApiUrl()}${courseId}`);
  return camelCaseObject(data);
}
