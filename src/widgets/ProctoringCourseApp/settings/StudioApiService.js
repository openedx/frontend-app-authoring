import { getAuthenticatedHttpClient, getSiteConfig } from '@openedx/frontend-base';

const getStudioBaseUrl = () => getSiteConfig().cmsBaseUrl;

class StudioApiService {
  static getProctoredExamSettingsUrl(courseID) {
    return `${getStudioBaseUrl()}/api/contentstore/v1/proctored_exam_settings/${courseID}`;
  }

  static getProctoredExamSettingsData(courseID) {
    const apiClient = getAuthenticatedHttpClient();
    const url = StudioApiService.getProctoredExamSettingsUrl(courseID);
    return apiClient.get(url);
  }

  static saveProctoredExamSettingsData(courseID, dataToSave) {
    const apiClient = getAuthenticatedHttpClient();
    const url = StudioApiService.getProctoredExamSettingsUrl(courseID);
    return apiClient.post(url, dataToSave);
  }

  static getStudioCourseRunUrl(courseID) {
    return `${getStudioBaseUrl()}/course/${courseID}`;
  }
}

export default StudioApiService;
