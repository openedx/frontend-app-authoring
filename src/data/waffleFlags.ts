/**
 * Studio's waffle flags: their API and their hook.
 *
 * `./api` and `./apiHooks` re-export everything here. This is a separate module so that code which needs only the
 * flags does not load everything else those two modules import: lodash, the library and search hooks, and the
 * Meilisearch client. The Studio header is such code, and it shows on every Studio page. Keep this module's imports
 * light.
 */
import { camelCaseObject, getAuthenticatedHttpClient } from '@openedx/frontend-base';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { authoringKey } from '@src/queryClient';
import { getCmsBaseUrl } from '@src/urls';

export const getApiWaffleFlagsUrl = (courseId?: string): string => {
  const baseUrl = getCmsBaseUrl();
  const apiPath = '/api/contentstore/v1/course_waffle_flags';

  return courseId ? `${baseUrl}${apiPath}/${courseId}` : `${baseUrl}${apiPath}`;
};

/**
 * The default values of waffle flags, used while we're loading the "real"
 * values from Studio's REST API, and/or if we fail to load them.
 * May drift from edx-platform's actual defaults!
 * TODO: clarify our strategy here: https://github.com/openedx/frontend-app-authoring/issues/2094
 */
export const waffleFlagDefaults = {
  enableNotifications: false,
  useNewVideoUploadsPage: true,
  useNewPdfEditor: true,
  useVideoGalleryFlow: false,
  enableAuthzCourseAuthoring: false,
} as const;

export type WaffleFlagName = keyof typeof waffleFlagDefaults;

export type WaffleFlagsStatus = { id: string | undefined; } & Record<WaffleFlagName, boolean>;

/**
 * Get Waffle Flags from Studio's REST API.
 * Don't use this directly; use the `useWaffleFlags()` hook.
 *
 * A `mockWaffleFlags()` method is available if you need to override this in
 * tests.
 *
 * @param courseId Get the flags for a specific course, which may be different
 *    than the system-wide flags.
 */
export async function getWaffleFlags(courseId?: string): Promise<WaffleFlagsStatus> {
  const { data } = await getAuthenticatedHttpClient()
    .get(getApiWaffleFlagsUrl(courseId));
  return {
    id: data.course_id,
    ...camelCaseObject(data),
  };
}

/**
 * Get the waffle flags (which enable/disable specific features). They may
 * depend on which course we're in.
 */
export const useWaffleFlags = (courseId?: string) => {
  const queryClient = useQueryClient();

  const { data, isPending: isLoading, isError } = useQuery({
    queryKey: authoringKey('waffleFlags', courseId),
    queryFn: () => getWaffleFlags(courseId),
    // Waffle flags change rarely, so never bother refetching them:
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  let globalDefaults: typeof waffleFlagDefaults | undefined;
  if (data === undefined && courseId) {
    // If course-specific waffle flags were requested, first default to the
    // global (studio-wide) flags until we've loaded the course-specific ones.
    globalDefaults = queryClient.getQueryData(authoringKey('waffleFlags', undefined));
  }
  return {
    ...waffleFlagDefaults,
    ...globalDefaults, // Only used if we're requesting course-specific flags.
    ...data, // the actual flag values loaded from the server
    id: courseId,
    isLoading,
    isError,
  };
};
