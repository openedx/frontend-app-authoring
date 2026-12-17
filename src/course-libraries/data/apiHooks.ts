import {
  type QueryClient,
  useQuery,
  skipToken,
  useMutation,
  UseQueryResult,
} from '@tanstack/react-query';
import { authoringKey } from '@src/queryClient';
import { UserTaskStatus } from '@src/data/constants';
import type { UserTaskStatusWithUuid } from '@src/data/types';
import {
  getEntityLinksSummaryByDownstreamContext,
  getEntityLinks,
  getCourseReadyToMigrateLegacyLibContentBlocks,
  migrateCourseReadyToMigrateLegacyLibContentBlocks,
  getCourseLegacyLibRefUpdateTaskStatus,
} from './api';

export const courseLibrariesQueryKeys = {
  all: authoringKey('courseLibraries'),
  courseLibraries: (courseId?: string) => [...courseLibrariesQueryKeys.all, courseId],
  courseReadyToSyncLibraries: ({
    contentType,
    courseId,
    readyToSync,
    upstreamKey,
  }: {
    contentType?: 'all' | 'components' | 'containers';
    courseId?: string;
    readyToSync?: boolean;
    upstreamKey?: string;
    pageSize?: number;
  }) => {
    const key: Array<string | boolean | number> = [...courseLibrariesQueryKeys.all];
    if (courseId !== undefined) {
      key.push(courseId);
    }
    if (contentType !== undefined) {
      key.push(contentType);
    }
    if (readyToSync !== undefined) {
      key.push(readyToSync);
    }
    if (upstreamKey !== undefined) {
      key.push(upstreamKey);
    }
    return key;
  },
  courseLibrariesSummary: (courseId?: string) => [...courseLibrariesQueryKeys.courseLibraries(courseId), 'summary'],
  legacyLibReadyToMigrateBlocks: (
    courseId: string,
  ) => [...courseLibrariesQueryKeys.courseLibraries(courseId), 'legacyLibReadyToMigrateBlocks'],
  legacyLibReadyToMigrateBlocksStatus: (courseId: string, taskId?: string) => [
    ...courseLibrariesQueryKeys.legacyLibReadyToMigrateBlocks(courseId),
    'status',
    { taskId },
  ],
};

export const useEntityLinks = ({
  courseId,
  readyToSync,
  useTopLevelParents,
  upstreamKey,
  contentType,
}: {
  courseId?: string;
  readyToSync?: boolean;
  useTopLevelParents?: boolean;
  upstreamKey?: string;
  contentType?: 'all' | 'components' | 'containers';
}) => (
  useQuery({
    queryKey: courseLibrariesQueryKeys.courseReadyToSyncLibraries({
      contentType: contentType ?? 'all',
      courseId,
      readyToSync,
      upstreamKey,
    }),
    queryFn: () =>
      getEntityLinks(
        courseId,
        readyToSync,
        useTopLevelParents,
        upstreamKey,
        contentType,
      ),
    enabled: courseId !== undefined || upstreamKey !== undefined || readyToSync !== undefined,
  })
);

/**
 * Hook to fetch publishable entity links summary by course key.
 */
export const useEntityLinksSummaryByDownstreamContext = (courseId?: string) => (
  useQuery({
    queryKey: courseLibrariesQueryKeys.courseLibrariesSummary(courseId),
    queryFn: () => getEntityLinksSummaryByDownstreamContext(courseId!),
    enabled: courseId !== undefined,
  })
);

/**
 * Title of a library linked to a course, read from the course's (cached) libraries summary,
 * which also covers libraries the user cannot view.
 *
 * @param courseId - Course key whose linked libraries are summarized.
 * @param libraryKey - Library key to look up; nothing is fetched while it is undefined.
 * @returns The library title, or undefined while loading or when the library is not linked.
 */
export const useCourseLibraryTitle = (courseId?: string, libraryKey?: string) => {
  const { data } = useEntityLinksSummaryByDownstreamContext(libraryKey ? courseId : undefined);
  return data?.find((library) => library.upstreamContextKey === libraryKey)?.upstreamContextTitle;
};

/**
 * Invalidates the downstream links query for a course.
 * Returns a promise that resolves once the active queries have refetched.
 */
export const invalidateLinksQuery = (queryClient: QueryClient, courseId: string) => (
  queryClient.invalidateQueries({
    queryKey: courseLibrariesQueryKeys.courseLibraries(courseId),
  })
);

export const useCourseLegacyLibReadyToMigrateBlocks = (courseId: string, enabled: boolean = true) => (
  useQuery({
    queryKey: courseLibrariesQueryKeys.legacyLibReadyToMigrateBlocks(courseId),
    queryFn: enabled && courseId ? () => getCourseReadyToMigrateLegacyLibContentBlocks(courseId) : skipToken,
  })
);

export const useMigrateCourseLegacyLibReadyToMigrateBlocks = (courseId: string) =>
  useMutation({
    mutationFn: () => migrateCourseReadyToMigrateLegacyLibContentBlocks(courseId),
    gcTime: 60, // Cache for 1 minute to prevent rapid re-run of updating references
  });

export const useCheckMigrateCourseLegacyLibReadyToMigrateBlocksOptions = (
  courseId: string,
  taskId?: string,
): UseQueryResult<UserTaskStatusWithUuid> =>
  useQuery({
    queryKey: courseLibrariesQueryKeys.legacyLibReadyToMigrateBlocksStatus(courseId, taskId),
    queryFn: taskId ? () => getCourseLegacyLibRefUpdateTaskStatus(courseId, taskId) : skipToken,
    refetchInterval: (query) => ([
        UserTaskStatus.Succeeded,
        UserTaskStatus.Failed,
        UserTaskStatus.Cancelled,
      ].includes(query.state.data?.state || UserTaskStatus.InProgress) ?
      false :
      2000),
  });
