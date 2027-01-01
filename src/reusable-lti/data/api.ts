import { camelCaseObject, getConfig } from '@edx/frontend-platform';
import { getAuthenticatedHttpClient } from '@edx/frontend-platform/auth';
import { CatalogPage, CatalogQuery } from './types';

const ORDERING = {
  name: undefined,
  recent: '-created_at',
  updated: '-updated_at',
};

export const getReusableConfigurationsUrl = () => `${getConfig().STUDIO_BASE_URL}/api/lti_consumer/v1/configurations/`;

export function catalogParameters(query: CatalogQuery = {}) {
  return {
    search: query.search || undefined,
    org: query.org || undefined,
    // An exact course run is always a course-level catalog, regardless of the saved level filter.
    context_type: query.courseKey ? 'course' : query.contextType,
    status: query.status,
    version: query.version,
    course_key: query.courseKey,
    ordering: ORDERING[query.ordering ?? 'name'],
    page: query.page ?? 1,
  };
}

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export async function getReusableConfigurations(query: CatalogQuery = {}): Promise<CatalogPage> {
  const { data } = await getAuthenticatedHttpClient().get(getReusableConfigurationsUrl(), {
    params: catalogParameters(query),
  });
  // A CMS 200 can still be HTML (e.g. a sign-in page) or lack the results the page needs.
  if (!isRecord(data) || typeof data.count !== 'number' || !Array.isArray(data.results)) {
    throw new Error('Unexpected reusable configuration catalog response');
  }
  return camelCaseObject(data) as CatalogPage;
}
