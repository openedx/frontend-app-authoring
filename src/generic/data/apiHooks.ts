import {
  useIsMutating,
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { NOTIFICATION_MESSAGES } from '@src/constants';
import { closeToastOutsideReact, showToastOutsideReact } from '@src/generic/toast-context';
import { authoringKey } from '@src/queryClient';
import { studioHomeQueryKeys } from '@src/studio-home/data/apiHooks';

import {
  createOrRerunCourse,
  getCourseRerun,
  getOrganizations,
  getTagsCount,
  type CreateOrRerunCourseData,
} from './api';

export const genericQueryKeys = {
  organizations: () => authoringKey('organizationList'),
  courseRerun: (courseId: string) => authoringKey('courseRerun', courseId),
  /** Mutation key for creating or rerunning a course */
  createOrRerunCourse: () => authoringKey('createOrRerunCourse'),
};

/**
 * A mutation that shows a "Saving" toast (or the given `notification`) while
 * it runs. Use `onSuccess` to invalidate the queries the mutation affects.
 */
export const useSavingMutation = <TData, TVariables>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  onSuccess: () => Promise<unknown> | void,
  notification: string = NOTIFICATION_MESSAGES.saving,
) =>
  useMutation({
    mutationFn,
    onMutate: () => showToastOutsideReact(notification),
    onSettled: () => closeToastOutsideReact(),
    onSuccess,
  });

/**
 * Builds the query to get a list of available organizations
 */
export const useOrganizationListData = (enabled: boolean = true) => (
  useQuery({
    queryKey: genericQueryKeys.organizations(),
    queryFn: getOrganizations,
    enabled,
  })
);

/**
 * Load the course that a rerun starts from.
 *
 * The rerun page loads it fresh on every visit, since the source course may
 * have been renamed in the meantime.
 */
export const useCourseRerunData = (courseId: string) => (
  useQuery({
    queryKey: genericQueryKeys.courseRerun(courseId),
    queryFn: () => getCourseRerun(courseId),
    refetchOnMount: 'always',
  })
);

/**
 * Create a course, or rerun one (when `sourceCourseKey` is set).
 *
 * On success the Studio Home course list is reloaded, so the new course (or the
 * rerun in progress) shows up there, and so is the list of organizations, which
 * may have gained the new course's organization.
 */
export const useCreateOrRerunCourse = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: genericQueryKeys.createOrRerunCourse(),
    mutationFn: (courseData: CreateOrRerunCourseData) => createOrRerunCourse(courseData),
    onSuccess: () => {
      // Not awaited: the form navigates away on success, and should not wait for these.
      // eslint-disable-next-line @typescript-eslint/no-floating-promises
      queryClient.invalidateQueries({ queryKey: studioHomeQueryKeys.allCoursesV2() });
      // eslint-disable-next-line @typescript-eslint/no-floating-promises
      queryClient.invalidateQueries({ queryKey: genericQueryKeys.organizations() });
    },
  });
};

/**
 * Whether a create or rerun course request is running, or the latest one
 * failed. For pages that show the status of a form deeper in the tree.
 */
export const useCreateOrRerunCourseStatus = () => {
  const mutationKey = genericQueryKeys.createOrRerunCourse();
  const isPending = useIsMutating({ mutationKey }) > 0;
  const statuses = useMutationState({ filters: { mutationKey }, select: (mutation) => mutation.state.status });
  return {
    isPending,
    isError: statuses[statuses.length - 1] === 'error',
  };
};

/**
 * Builds the query to get tags count of the whole contentId course and
 * returns the tags count of the specific contentId.
 */
export const useContentTagsCount = (contentId?: string) => {
  let contentPattern: string | undefined;
  if (!contentId || contentId.includes('course-v1')) {
    // If the contentId is a course, we want to get the tags count only for the course
    contentPattern = contentId;
  } else {
    // If the contentId is not a course, we want to get the tags count for all the content of the course
    contentPattern = contentId.replace(/\+type@.*$/, '*');
  }
  return useQuery({
    queryKey: authoringKey('contentTagsCount', contentPattern),
    queryFn: () => getTagsCount(contentPattern),
    select: (data) => (contentId ? (data[contentId] || 0) : 0), // Return the tags count of the specific contentId
    enabled: !!contentId,
  });
};
