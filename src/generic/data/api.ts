import { camelCaseObject, getConfig } from '@edx/frontend-platform';
import { getAuthenticatedHttpClient } from '@edx/frontend-platform/auth';
import isEmpty from 'lodash/isEmpty';

import { getLibraryContainerCopyApiUrl } from '@src/library-authoring/data/api';
import { convertObjectToSnakeCase } from '@src/utils';

export const getApiBaseUrl = () => getConfig().STUDIO_BASE_URL;
export const getCreateOrRerunCourseUrl = () => new URL('course/', getApiBaseUrl()).href;
export const getCourseRerunUrl = (courseId: string) =>
  new URL(
    `/api/contentstore/v1/course_rerun/${courseId}`,
    getApiBaseUrl(),
  ).href;
export const getOrganizationsUrl = () => new URL('organizations', getApiBaseUrl()).href;
export const getClipboardUrl = () => `${getApiBaseUrl()}/api/content-staging/v1/clipboard/`;
export const getTagsCountApiUrl = (contentPattern: string) =>
  new URL(
    `api/content_tagging/v1/object_tag_counts/${contentPattern}/?count_implicit`,
    getApiBaseUrl(),
  ).href;

/**
 * Get's organizations data. Returns list of organization names.
 */
export async function getOrganizations(): Promise<string[]> {
  const { data } = await getAuthenticatedHttpClient().get(
    getOrganizationsUrl(),
  );
  return camelCaseObject(data);
}

/** The course a rerun starts from. */
export interface CourseRerunData {
  allowUnicodeCourseId?: boolean;
  courseCreatorStatus?: string;
  displayName: string;
  number: string;
  org: string;
  run: string;
}

/**
 * Get's course rerun data.
 */
export async function getCourseRerun(courseId: string): Promise<CourseRerunData> {
  const { data } = await getAuthenticatedHttpClient().get(
    getCourseRerunUrl(courseId),
  );
  return camelCaseObject(data);
}

export interface CreateOrRerunCourseData {
  displayName: string;
  org: string;
  number: string;
  run: string;
  /** Only for a rerun: the course to copy. */
  sourceCourseKey?: string;
}

/**
 * What the server answers to a create or rerun request. A request it refuses
 * (for example because the course already exists) still succeeds, with `errMsg`.
 */
export interface CreateOrRerunCourseResponse {
  url?: string;
  courseKey?: string;
  destinationCourseKey?: string;
  errMsg?: string;
}

/**
 * Create or rerun course with data.
 */
export async function createOrRerunCourse(courseData: CreateOrRerunCourseData): Promise<CreateOrRerunCourseResponse> {
  const { data } = await getAuthenticatedHttpClient().post(
    getCreateOrRerunCourseUrl(),
    convertObjectToSnakeCase(courseData, true),
  );
  return camelCaseObject(data);
}

export interface ClipboardStatus {
  content: {
    id: number;
    userId: number;
    created: string; // e.g. '2024-08-28T19:02:08.272192Z'
    purpose: 'clipboard';
    status: 'ready' | 'loading' | 'expired' | 'error';
    blockType: string;
    blockTypeDisplay: string;
    olxUrl: string;
    displayName: string;
  } | null;
  sourceUsageKey: string; // May be an empty string
  sourceContextTitle: string; // May be an empty string
  sourceEditUrl: string; // May be an empty string
}

/**
 * Retrieves user's clipboard.
 */
export async function getClipboard(): Promise<ClipboardStatus> {
  const { data } = await getAuthenticatedHttpClient()
    .get(getClipboardUrl());

  return camelCaseObject(data);
}

/**
 * Updates user's clipboard.
 */
export async function updateClipboard(usageKey: string): Promise<ClipboardStatus | undefined> {
  let response;
  if (usageKey.startsWith('lct:')) {
    response = await getAuthenticatedHttpClient().post(getLibraryContainerCopyApiUrl(usageKey));
  } else {
    response = await getAuthenticatedHttpClient().post(getClipboardUrl(), { usage_key: usageKey });
  }

  if (isEmpty(response.data)) {
    return undefined;
  }

  return camelCaseObject(response.data);
}

/**
 * Gets the tags count of multiple content by id separated by commas or a pattern using a '*' wildcard.
 */
export async function getTagsCount(contentPattern?: string): Promise<Record<string, number>> {
  if (!contentPattern) {
    throw new Error('contentPattern is required');
  }

  const { data } = await getAuthenticatedHttpClient()
    .get(getTagsCountApiUrl(contentPattern));

  return data;
}
