import { useEffect, useMemo, useState } from 'react';
import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import type { AxiosError } from 'axios';

import { useUserPermissions } from '@src/authz/data/apiHooks';
import { COURSE_PERMISSIONS } from '@src/authz/constants';
import { useWaffleFlags } from '@src/data/apiHooks';
import type { PermissionValidationQuery } from '@src/authz/types';
import { authoringKey } from '@src/queryClient';

import * as api from './api';
import type {
  CompetencyCriteriaGroup,
  CompetencyCriterion,
  CompetencyGroupLogicOperator,
  CreateCompetencyCriterionPayload,
  CreateCompetencyCriterionResponse,
  GradeRulePayload,
} from './types';

/**
 * Query key factory for competency-management data, following the same
 * `all -> one entity -> its sub-resources` shape as `taxonomyQueryKeys`
 * (`src/taxonomy/data/apiHooks.ts`), so invalidating `competency(tagId)`
 * would clear every query scoped to one competency at once.
 */
export const competencyQueryKeys = {
  all: authoringKey('competencyManagement'),
  /** Base key for data specific to one competency (tag). No data is stored directly in this key.
   * @param tagId ID of the competency (tag)
   */
  competency: (tagId: number) => [...competencyQueryKeys.all, 'competency', tagId],
  competencyCriteriaGroups: (tagId: number, courseKeys?: string[]) => [
    ...competencyQueryKeys.competency(tagId),
    'criteriaGroups',
    ...(courseKeys ? [courseKeys] : []),
  ],
  competencyBlockedCourses: (tagId: number, courseKeys?: string[]) => [
    ...competencyQueryKeys.competency(tagId),
    'blockedCourses',
    ...(courseKeys ? [courseKeys] : []),
  ],
  /** The studio-wide default rule profile. */
  defaultRuleProfile: () => [...competencyQueryKeys.all, 'defaultRuleProfile'],
} satisfies Record<
  string,
  Array<string | number | undefined> | ((...args: any[]) => Array<string | number | string[] | undefined>)
>;

/**
 * @param courseKeys The listed courses' keys; `undefined` until the course list's first page has loaded,
 * and while a failed list has no data, which keeps the query disabled.
 */
export const useCompetencyCriteriaGroups = (tagId: number, courseKeys: string[] | undefined) => (
  useQuery({
    queryKey: competencyQueryKeys.competencyCriteriaGroups(tagId, courseKeys),
    queryFn: courseKeys !== undefined
      ? () => api.getCompetencyCriteriaGroups(tagId, courseKeys)
      : skipToken,
  })
);

/**
 * Load which of the listed courses an ancestor or descendant of the competency already blocks.
 * Skipped until at least one course is listed.
 */
export const useCompetencyBlockedCourses = (tagId: number, courseKeys: string[] | undefined) => (
  useQuery({
    queryKey: competencyQueryKeys.competencyBlockedCourses(tagId, courseKeys),
    queryFn: courseKeys?.length
      ? () => api.getCompetencyBlockedCourses(tagId, courseKeys)
      : skipToken,
    // The app's one-hour `staleTime` would otherwise serve a cached answer on a revisit, and
    // the answer changes through writes made under another competency, which nothing here invalidates.
    gcTime: 0,
  })
);

export const useDefaultCompetencyRuleProfile = () => (
  useQuery({
    queryKey: competencyQueryKeys.defaultRuleProfile(),
    queryFn: () => api.getDefaultCompetencyRuleProfile(),
  })
);

/**
 * Refresh every scoped criteria-groups entry of one competency after a write.
 * The inactive entries (other course-list pages) are removed rather than only
 * marked stale, so revisiting a page can't briefly show its pre-write counts.
 * @returns The invalidation promise, which settles once the active refetch lands.
 */
const refreshCompetencyCriteriaGroups = (queryClient: QueryClient, tagId: number) => {
  const queryKey = competencyQueryKeys.competencyCriteriaGroups(tagId);
  queryClient.removeQueries({ queryKey, type: 'inactive' });
  return queryClient.invalidateQueries({ queryKey });
};

/**
 * Refresh the groups after a failed save only when the server answered with a 4xx, so the groups may have changed
 * under the author. With no response (network down) or a 5xx, the refetch would likely fail too, and its error
 * would replace the tree and the confirmation dialog still showing the save's own failure.
 */
const refreshGroupsAfterRejectedSave = (queryClient: QueryClient, tagId: number, error: unknown) => {
  const status = isAxiosError(error) ? error.response?.status : undefined;
  return status !== undefined && status >= 400 && status < 500
    ? refreshCompetencyCriteriaGroups(queryClient, tagId)
    : undefined;
};

/** Build the mutation to create a new criterion under a competency,
 * refreshing its criteria groups on success.
 */
export const useCreateCompetencyCriterion = () => {
  const queryClient = useQueryClient();
  return useMutation<
    CreateCompetencyCriterionResponse,
    AxiosError<Record<string, string[]>>,
    { tagId: number; payload: CreateCompetencyCriterionPayload; }
  >({
    mutationFn: (
      { tagId, payload }: { tagId: number; payload: CreateCompetencyCriterionPayload; },
    ) => api.createCompetencyCriterion(tagId, payload),
    // Returned so the mutation stays pending until the refetch completes.
    onSuccess: (_data, { tagId }) => refreshCompetencyCriteriaGroups(queryClient, tagId),
  });
};

/** Build the mutation to update a bottom-tier group's any/all combining
 * logic (`#760`). It refreshes the competency's criteria groups on success, and on failure only when the server
 * answered with a 4xx. It stays pending until a refresh it started lands.
 */
export const useUpdateCompetencyCriteriaGroupOperator = () => {
  const queryClient = useQueryClient();
  return useMutation<
    CompetencyCriteriaGroup,
    AxiosError<Record<string, string[]>>,
    { tagId: number; groupId: number; logicOperator: CompetencyGroupLogicOperator; }
  >({
    mutationFn: (
      { tagId, groupId, logicOperator }: {
        tagId: number;
        groupId: number;
        logicOperator: CompetencyGroupLogicOperator;
      },
    ) => api.updateCompetencyCriteriaGroupOperator(tagId, groupId, logicOperator),
    onSuccess: (_data, { tagId }) => refreshCompetencyCriteriaGroups(queryClient, tagId),
    onError: (error, { tagId }) => refreshGroupsAfterRejectedSave(queryClient, tagId, error),
  });
};

/** Build the mutation to batch-update a rule box's score threshold (`#759`).
 * It refreshes the competency's criteria groups on success, and on failure only when the server answered with
 * a 4xx. It stays pending until a refresh it started lands. `tagId` is only used for that refresh - the
 * endpoint's own URL isn't nested under a competency.
 */
export const useUpdateCompetencyCriteriaRule = () => {
  const queryClient = useQueryClient();
  return useMutation<
    CompetencyCriterion[],
    AxiosError<Record<string, string[]>>,
    { tagId: number; groupId: number; criterionIds: number[]; ruleType: string; rulePayload: GradeRulePayload; }
  >({
    mutationFn: (
      { groupId, criterionIds, ruleType, rulePayload }: {
        tagId: number;
        groupId: number;
        criterionIds: number[];
        ruleType: string;
        rulePayload: GradeRulePayload;
      },
    ) => api.updateCompetencyCriteriaRule(groupId, criterionIds, ruleType, rulePayload),
    onSuccess: (_data, { tagId }) => refreshCompetencyCriteriaGroups(queryClient, tagId),
    onError: (error, { tagId }) => refreshGroupsAfterRejectedSave(queryClient, tagId, error),
  });
};

/**
 * Build the mutation to delete a group (`#709`). It refetches the groups on success, and on failure only when the
 * server answered with a 4xx. It stays pending until a refetch it started lands.
 */
export const useDeleteCompetencyCriteriaGroup = () => {
  const queryClient = useQueryClient();
  return useMutation<void, AxiosError, { tagId: number; groupId: number; }>({
    mutationFn: ({ tagId, groupId }) => api.deleteCompetencyCriteriaGroup(tagId, groupId),
    onSuccess: (_data, { tagId }) => refreshCompetencyCriteriaGroups(queryClient, tagId),
    onError: (error, { tagId }) => refreshGroupsAfterRejectedSave(queryClient, tagId, error),
  });
};

/**
 * Build the mutation to delete one criterion (`#674`). It refetches the groups on success, and on failure only when
 * the server answered with a 4xx. It stays pending until a refetch it started lands.
 */
export const useDeleteCompetencyCriterion = () => {
  const queryClient = useQueryClient();
  return useMutation<void, AxiosError, { tagId: number; criterionId: number; }>({
    mutationFn: ({ tagId, criterionId }) => api.deleteCompetencyCriterion(tagId, criterionId),
    onSuccess: (_data, { tagId }) => refreshCompetencyCriteriaGroups(queryClient, tagId),
    onError: (error, { tagId }) => refreshGroupsAfterRejectedSave(queryClient, tagId, error),
  });
};

/**
 * Thrown by a rule box delete that stopped at its first non-404 error. `removedCount` is how many of the box's
 * criteria were gone by then, a 404 counting as gone, so a caller can tell "nothing was removed" from "part of the
 * box was removed" without reading the refetched data, which is stale when the refetch fails too.
 */
export class RuleBoxDeleteError extends Error {
  readonly removedCount: number;

  constructor(removedCount: number, cause: unknown) {
    super(cause instanceof Error ? cause.message : 'Rule box delete failed', { cause });
    this.name = 'RuleBoxDeleteError';
    this.removedCount = removedCount;
  }
}

/**
 * Build the mutation to delete a rule box's criteria, one request at a time. The backend locks the competency's tag
 * row during a criterion delete, so parallel requests would not leave an empty group stored. The requests are still
 * sequential, because a failed run has to stop at its first failure with a known number of criteria removed. It then
 * throws a `RuleBoxDeleteError` carrying that number. A 404 means the criterion is already gone, so it counts as
 * removed and the run goes on.
 * It refetches the groups on success. On failure it refetches when part of the box was removed, or when the failed
 * request got a 4xx, and not on a 5xx or no response. The refetch promise is returned, so `isPending` stays true
 * until the panel is fresh. Otherwise the stale box would briefly show an enabled ⋮ whose next click re-sends ids
 * that are already gone.
 */
export const useDeleteCompetencyRuleBox = () => {
  const queryClient = useQueryClient();
  return useMutation<void, RuleBoxDeleteError, { tagId: number; criterionIds: number[]; }>({
    mutationFn: async ({ tagId, criterionIds }) => {
      let removedCount = 0;
      for (const criterionId of criterionIds) {
        try {
          await api.deleteCompetencyCriterion(tagId, criterionId);
        } catch (error) {
          if (!isAxiosError(error) || error.response?.status !== 404) {
            throw new RuleBoxDeleteError(removedCount, error);
          }
        }
        removedCount += 1;
      }
    },
    onSuccess: (_data, { tagId }) => refreshCompetencyCriteriaGroups(queryClient, tagId),
    // Part of the box is gone, so the groups changed even when the failure was a 5xx or no response.
    onError: (error, { tagId }) => (
      error.removedCount > 0
        ? refreshCompetencyCriteriaGroups(queryClient, tagId)
        : refreshGroupsAfterRejectedSave(queryClient, tagId, error.cause)
    ),
  });
};

export interface UseCourseTaggingPermissionsReturn {
  isLoading: boolean;
  isError: boolean;
  isAuthzEnabled: boolean;
  permissionsByCourseId: Record<string, boolean>;
}

/**
 * Whether the signed-in author can manage this competency's associations for
 * each of the given courses, via the `courses.manage_tags` authz action
 * (`COURSE_PERMISSIONS.MANAGE_TAGS`).
 *
 * It has to serve both the pre-authz path and the authz path: every course
 * resolves to `true` when `enableAuthzCourseAuthoring` is off, and to `false`
 * while that flag or the permissions call is loading.
 *
 * It also works around `useUserPermissions` keying its cache on the whole
 * query object: adding a course (e.g. expanding a second one) makes a new,
 * momentarily loading query, which would flip every already-resolved course
 * back to `false`. A course id's last-known answer is kept instead.
 */
export const useCourseTaggingPermissions = (courseIds: string[]): UseCourseTaggingPermissionsReturn => {
  // `AUTHZ_COURSE_AUTHORING_FLAG` is a `CourseWaffleFlag`, read per course on the platform. This reads
  // the studio-wide value, which can disagree with a course-scoped override. With the flag off the client
  // reports every course editable and the backend refuses unauthorized creates.
  const waffleFlags = useWaffleFlags();
  const isWaffleFlagsLoading = waffleFlags?.isLoading ?? true;
  const isAuthzEnabled = waffleFlags?.enableAuthzCourseAuthoring ?? false;

  // Memoized on a sorted id string, not the array reference, so the query object (and the cache key
  // that embeds it) stays stable across equivalent `courseIds` arrays.
  const sortedCourseIdsKey = [...courseIds].sort().join(',');
  const query = useMemo<PermissionValidationQuery>(() => {
    if (!sortedCourseIdsKey) {
      return {};
    }
    return sortedCourseIdsKey.split(',').reduce<PermissionValidationQuery>((acc, courseId) => {
      acc[courseId] = { action: COURSE_PERMISSIONS.MANAGE_TAGS, scope: courseId };
      return acc;
    }, {});
  }, [sortedCourseIdsKey]);

  const shouldValidatePermissions = isAuthzEnabled && courseIds.length > 0;
  const {
    isLoading: isLoadingUserPermissions,
    isError: isUserPermissionsError,
    data: userPermissions,
  } = useUserPermissions(
    query,
    shouldValidatePermissions,
  );

  const isLoading = isWaffleFlagsLoading || (isAuthzEnabled && isLoadingUserPermissions);
  const isError = isAuthzEnabled && isUserPermissionsError;

  const [resolvedAnswers, setResolvedAnswers] = useState<Record<string, boolean>>({});
  useEffect(() => {
    if (!isLoadingUserPermissions && userPermissions) {
      setResolvedAnswers((prev) => ({ ...prev, ...userPermissions }));
    }
  }, [isLoadingUserPermissions, userPermissions]);

  const permissionsByCourseId = useMemo(() => {
    const result: Record<string, boolean> = {};
    courseIds.forEach((courseId) => {
      if (isWaffleFlagsLoading) {
        result[courseId] = false;
      } else {
        result[courseId] = isAuthzEnabled ? (resolvedAnswers[courseId] ?? false) : true;
      }
    });
    return result;
  }, [courseIds, isWaffleFlagsLoading, isAuthzEnabled, resolvedAnswers]);

  return {
    isLoading,
    isError,
    isAuthzEnabled,
    permissionsByCourseId,
  };
};
