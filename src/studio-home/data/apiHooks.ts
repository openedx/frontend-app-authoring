import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { authoringKey } from '@src/queryClient';
import {
  getStudioHomeData,
  getStudioHomeLibraries,
  getStudioHomeCoursesV2,
  handleCourseNotification,
  sendRequestForCourseCreator,
} from './api';

export interface StudioHomeCoursesV2Params {
  page?: number;
  pageSize?: number;
  search?: string;
  order?: string;
  archivedOnly?: boolean;
  activeOnly?: boolean;
  startDateOnOrAfter?: string;
  startDateOnOrBefore?: string;
}

export const studioHomeQueryKeys = {
  all: authoringKey('studioHome'),
  /**
   * Key for the Studio Home data (permissions and site settings)
   */
  home: () => [...studioHomeQueryKeys.all, 'home'],
  /**
   * Base key for list of v1/legacy libraries
   */
  librariesV1: () => [...studioHomeQueryKeys.all, 'librariesV1'],
  /**
   * Base key for every page of v2 courses
   */
  allCoursesV2: () => [...studioHomeQueryKeys.all, 'coursesV2'],
  /**
   * Key for a page of v2 courses, filtered/paginated/sorted by params, plus an
   * optional raw query string (such as `?org=edX`) taken from the page URL.
   */
  coursesV2: (
    params: StudioHomeCoursesV2Params,
    urlQuery: string = '',
  ) => [...studioHomeQueryKeys.allCoursesV2(), params, urlQuery],
  /**
   * Mutation key for requesting course creator rights
   */
  requestCourseCreator: () => [...studioHomeQueryKeys.all, 'requestCourseCreator'],
  /**
   * Mutation key for dismissing a failed course rerun notification
   */
  deleteCourseNotification: () => [...studioHomeQueryKeys.all, 'deleteCourseNotification'],
};

/**
 * Load the Studio Home data: the user's permissions and the site settings.
 *
 * Studio Home and the course pages share this query. It rarely changes, so most
 * readers use the cached copy. A page that wants it fresh on every visit (like
 * Studio Home itself) passes `reloadOnMount`.
 *
 * Other readers do not retry a failed load when they mount: a page that shows a
 * spinner instead of its content while this loads would otherwise loop.
 */
export const useStudioHomeData = (options?: { reloadOnMount?: boolean; }) => (
  useQuery({
    queryKey: studioHomeQueryKeys.home(),
    queryFn: getStudioHomeData,
    refetchOnMount: options?.reloadOnMount ? 'always' : undefined,
    retryOnMount: !!options?.reloadOnMount,
  })
);

export const useLibrariesV1Data = (enabled: boolean = true) => (
  useQuery({
    queryKey: studioHomeQueryKeys.librariesV1(),
    queryFn: getStudioHomeLibraries,
    enabled,
  })
);

/**
 * Fetch a page of courses from the v2 (paginated/filterable) courses API.
 */
export const useStudioHomeCoursesV2 = (
  params: StudioHomeCoursesV2Params,
  options?: {
    enabled?: boolean;
    /** Keep the previous parameters' page as `data` (with `isPlaceholderData` set) while a new page loads. */
    keepPreviousData?: boolean;
    /** A raw query string (such as `?org=edX`) to append to the URL, on top of `params`. */
    urlQuery?: string;
  },
) => (
  useQuery({
    queryKey: studioHomeQueryKeys.coursesV2(params, options?.urlQuery),
    queryFn: () => getStudioHomeCoursesV2(options?.urlQuery ?? '', params),
    enabled: options?.enabled ?? true,
    placeholderData: options?.keepPreviousData ? keepPreviousData : undefined,
  })
);

/**
 * Invalidate the Studio Home data and every page of the course list.
 */
export const useInvalidateStudioHome = () => {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: studioHomeQueryKeys.home() }),
      queryClient.invalidateQueries({ queryKey: studioHomeQueryKeys.allCoursesV2() }),
    ]);
};

/**
 * Ask for the right to create courses. On success, the Studio Home data is
 * reloaded so it shows the new course creator status.
 */
export const useRequestCourseCreator = () => {
  const invalidateStudioHome = useInvalidateStudioHome();
  return useMutation({
    mutationKey: studioHomeQueryKeys.requestCourseCreator(),
    mutationFn: sendRequestForCourseCreator,
    onSuccess: invalidateStudioHome,
  });
};

/**
 * Dismiss the notification of a course rerun (the `dismissLink` of an
 * in-process course action). On success, the course list is reloaded.
 */
export const useDeleteCourseNotification = () => {
  const invalidateStudioHome = useInvalidateStudioHome();
  return useMutation({
    mutationKey: studioHomeQueryKeys.deleteCourseNotification(),
    mutationFn: (dismissLink: string) => handleCourseNotification(dismissLink),
    onSuccess: invalidateStudioHome,
  });
};
