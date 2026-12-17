import { camelCaseObject, snakeCaseObject, getConfig } from '@edx/frontend-platform';
import { getAuthenticatedHttpClient } from '@edx/frontend-platform/auth';
import { type COURSE_CREATOR_STATES } from '@src/constants';

export const getApiBaseUrl = () => getConfig().STUDIO_BASE_URL;
export const getStudioHomeApiUrl = () => new URL('api/contentstore/v1/home', getApiBaseUrl()).href;
export const getStudioHomeCoursesV2ApiUrl = () => `${getApiBaseUrl()}/api/contentstore/v2/home/courses`;
export const getRequestCourseCreatorUrl = () => new URL('request_course_creator', getApiBaseUrl()).href;
export const getCourseNotificationUrl = (url: string) => new URL(url, getApiBaseUrl()).href;

/**
 * The Studio Home data: user permissions and site-wide settings.
 *
 * The API also returns empty `courses`, `archivedCourses` and
 * `inProcessCourseActions` lists. The real ones come from the course list
 * endpoint (`getStudioHomeCoursesV2`).
 */
export interface StudioHomeData {
  allowCourseReruns?: boolean;
  allowToCreateNewOrg?: boolean;
  canCreateOrganizations?: boolean;
  allowedOrganizations?: string[];
  allowedOrganizationsForLibraries?: string[];
  courseCreatorStatus?: (typeof COURSE_CREATOR_STATES)[keyof typeof COURSE_CREATOR_STATES];
  optimizationEnabled?: boolean;
  librariesV1Enabled?: boolean;
  librariesV2Enabled?: boolean;
  platformName?: string;
  rerunCreatorStatus?: boolean;
  requestCourseCreatorUrl?: string;
  showNewLibraryV2Button?: boolean;
  studioRequestEmail?: string;
  studioName?: string;
  studioShortName?: string;
  techSupportEmail?: string;
  userIsActive?: boolean;
  canAccessAdvancedSettings?: boolean;
}

/**
 * Get's studio home data.
 */
export async function getStudioHomeData(): Promise<StudioHomeData> {
  const { data } = await getAuthenticatedHttpClient().get(getStudioHomeApiUrl());
  return camelCaseObject(data);
}

/** Get list of courses from the deprecated non-paginated API */
export async function getStudioHomeCourses(search: string) {
  const { data } = await getAuthenticatedHttpClient().get(
    `${getApiBaseUrl()}/api/contentstore/v1/home/courses${search}`,
  );
  return camelCaseObject(data);
}
/**
 * Get's studio home courses.
 * Note: We are changing /api/contentstore/v1 to /api/contentstore/v2 due to upcoming breaking changes.
 * Features such as pagination, filtering, and ordering are better handled in the new version.
 * Please refer to this PR for further details: https://github.com/openedx/edx-platform/pull/34173
 */
export async function getStudioHomeCoursesV2(
  search: string,
  customParams: object = {},
): Promise<StudioHomeCoursesV2Response> {
  const customParamsFormat = snakeCaseObject(customParams);
  const { data } = await getAuthenticatedHttpClient().get(
    `${getStudioHomeCoursesV2ApiUrl()}${search}`,
    { params: customParamsFormat },
  );
  return camelCaseObject(data);
}

export interface Course {
  courseKey: string;
  displayName: string;
  lmsLink: string | null;
  number: string;
  org: string;
  rerunLink: string | null;
  run: string;
  url: string;
  displayOrg?: string;
  displayNumber?: string;
}

/** A course rerun that is still running, or that failed. */
export interface InProcessCourseAction {
  courseKey: string;
  displayName: string;
  org: string;
  number: string;
  run: string;
  isFailed: boolean;
  isInProgress: boolean;
  dismissLink: string;
}

export interface StudioHomeCoursesV2Response {
  results: {
    courses: Course[];
    archivedCourses?: Course[];
    inProcessCourseActions?: InProcessCourseAction[];
  };
  numPages: number;
  count: number;
}

export interface LibraryV1Data {
  displayName: string;
  libraryKey: string;
  url: string;
  org: string;
  number: string;
  canEdit: boolean;
  isMigrated: boolean;
  migratedToTitle?: string;
  migratedToKey?: string;
  migratedToCollectionKey?: string | null;
  migratedToCollectionTitle?: string | null;
}

export interface LibrariesV1ListData {
  libraries: LibraryV1Data[];
}

export async function getStudioHomeLibraries(): Promise<LibrariesV1ListData> {
  const { data } = await getAuthenticatedHttpClient().get(`${getStudioHomeApiUrl()}/libraries`);
  return camelCaseObject(data);
}

export const getLibraryV1ExportUrl = (libraryKey: string) => new URL(`export/${libraryKey}`, getApiBaseUrl()).href;

/**
 * Handle course notification requests.
 */
export async function handleCourseNotification(url: string): Promise<object> {
  const { data } = await getAuthenticatedHttpClient().delete(getCourseNotificationUrl(url));
  return camelCaseObject(data);
}

/**
 * Send user request to course creation access for studio home data.
 */
export async function sendRequestForCourseCreator(): Promise<object> {
  const { data } = await getAuthenticatedHttpClient().post(getRequestCourseCreatorUrl());
  return camelCaseObject(data);
}
