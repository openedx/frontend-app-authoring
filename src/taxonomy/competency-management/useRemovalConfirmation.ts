import { useCallback, useLayoutEffect, useRef } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import type { CourseOutline } from '@src/course-outline/data';
// The `data` barrel does not export the query keys. This is the key the provider's outline fetches are cached under.
import { courseOutlineQueryKeys } from '@src/course-outline/data/queryKeys';

import type { RemovalDialogState } from './CompetencyAssociationsContext';
import { RemovalFailure, RemovalTargetKind } from './constants';
import { competencyQueryKeys, RuleBoxDeleteError } from './data/apiHooks';
import type { CompetencyCriteriaGroupsResponse, CompetencyRuleProfile } from './data/types';
import type { CompetencyCriteriaGroupsIndex, RemovalTarget } from './utils';
import {
  buildCompetencyCriteriaGroupsIndex,
  subsectionNamesFromOutline,
  summarizeRemoval,
} from './utils';

interface OutlineNames {
  courseNamesByKey: Map<string, string>;
  subsectionNamesByUsageKey: Record<string, string>;
}

/** Rebuilds a failed removal's dialog, so a retry describes and sends only what is left.
 *
 * A rule box's deletes stop at the first failure, and `removedCount` is how many of its criteria were removed before
 * it. The cached data cannot say, because it is the pre-delete data when no refetch ran or the refetch failed too.
 * Those criteria are dropped from the data before the summary is built, so the last-association warning counts only
 * what the course still holds.
 *
 * Returns `null` when the target is gone from the data, which is the outcome the author asked for.
 */
const buildRemovalDialogStateAfterFailure = (
  target: RemovalTarget,
  removedCount: number,
  cachedGroupsData: CompetencyCriteriaGroupsResponse,
  systemDefaultProfile: CompetencyRuleProfile,
  { courseNamesByKey, subsectionNamesByUsageKey }: OutlineNames,
): RemovalDialogState | null => {
  let retryTarget: RemovalTarget = target;
  let dataAfterRemoval = cachedGroupsData;
  if (target.kind === RemovalTargetKind.RuleBox) {
    const criterionIdsRemoved = target.criterionIds.slice(0, removedCount);
    const criterionIdsNotYetRemoved = target.criterionIds.slice(removedCount);
    dataAfterRemoval = {
      ...cachedGroupsData,
      criteria: cachedGroupsData.criteria.filter((criterion) => !criterionIdsRemoved.includes(criterion.id)),
    };
    retryTarget = {
      ...target,
      criterionIds: criterionIdsNotYetRemoved.filter((id) =>
        dataAfterRemoval.criteria.some((criterion) => criterion.id === id)
      ),
    };
  }
  const summary = summarizeRemoval(
    retryTarget,
    buildCompetencyCriteriaGroupsIndex(dataAfterRemoval),
    systemDefaultProfile,
    courseNamesByKey,
    subsectionNamesByUsageKey,
  );
  if (summary === null) {
    return null;
  }
  return {
    target: retryTarget,
    summary,
    failure: removedCount > 0 ? RemovalFailure.PartlyRemoved : RemovalFailure.NothingRemoved,
  };
};

interface UseRemovalConfirmationArgs {
  tagId: number;
  /** The listed course keys the groups query is scoped to, which are part of its cache key. */
  listedCourseKeys: string[] | undefined;
  index: CompetencyCriteriaGroupsIndex | undefined;
  systemDefaultProfile: CompetencyRuleProfile | undefined;
  /** The courses whose cached outlines name the dialog's courses and subsections. */
  courseIdsWithGroups: string[];
  /** Held by the provider because its `tagId` reset clears it during render, before the delete callbacks below are
   * created. */
  removalDialogState: RemovalDialogState | null;
  setRemovalDialogState: Dispatch<SetStateAction<RemovalDialogState | null>>;
  isDeletingGroupOrRuleBoxOrCriterion: boolean;
  /** True while an association is being created. Removal requests and confirmations are ignored then. */
  isAssociating: boolean;
  /** The provider's latest generation, a counter bumped on every competency change. A failure that lands after a
   * competency switch is told apart by comparing against it. */
  generationRef: { readonly current: number; };
  /** The delete functions throw when their request fails, and `confirmRemoval` reports that failure in the dialog. */
  removeCriterion: (criterionId: number, returnFocusTo: 'group' | 'subsection') => Promise<void>;
  deleteRuleBox: (groupId: number, criterionIds: number[]) => Promise<void>;
  deleteGroup: (groupId: number) => Promise<void>;
}

/** Owns the removal confirmation flow: opening it, running the delete it names, and reporting a failure. */
export function useRemovalConfirmation({
  tagId,
  listedCourseKeys,
  index,
  systemDefaultProfile,
  courseIdsWithGroups,
  removalDialogState,
  setRemovalDialogState,
  isDeletingGroupOrRuleBoxOrCriterion,
  isAssociating,
  generationRef,
  removeCriterion,
  deleteRuleBox,
  deleteGroup,
}: UseRemovalConfirmationArgs) {
  const queryClient = useQueryClient();

  // The latest `removalDialogState`, so `confirmRemoval` acts on the dialog as last rendered, not as it was when the
  // callback was created.
  const removalDialogStateRef = useRef(removalDialogState);
  useLayoutEffect(() => {
    removalDialogStateRef.current = removalDialogState;
  }, [removalDialogState]);
  // Closes the gap between a confirm click and the render that disables the dialog's button. Without it, a second call
  // in the same tick could start another delete, or close the dialog as if its own delete had succeeded. It holds the
  // generation that started the confirm, so a confirm still pending for the previous competency does not block one
  // for the current competency.
  const confirmingGenerationRef = useRef<number | null>(null);

  // Reads names from the cached course outlines, the same responses that decide which courses are accessible.
  const outlineNames = useCallback(() => {
    const courseNamesByKey = new Map<string, string>();
    let subsectionNamesByUsageKey: Record<string, string> = {};
    courseIdsWithGroups.forEach((courseId) => {
      const outline = queryClient.getQueryData<CourseOutline>(courseOutlineQueryKeys.index(courseId));
      if (outline) {
        courseNamesByKey.set(courseId, outline.courseStructure.displayName);
        subsectionNamesByUsageKey = {
          ...subsectionNamesByUsageKey,
          ...subsectionNamesFromOutline(outline.courseStructure),
        };
      }
    });
    return { courseNamesByKey, subsectionNamesByUsageKey };
  }, [courseIdsWithGroups, queryClient]);

  const requestRemoval = useCallback((target: RemovalTarget) => {
    if (isDeletingGroupOrRuleBoxOrCriterion || isAssociating || !index || !systemDefaultProfile) {
      return;
    }
    const { courseNamesByKey, subsectionNamesByUsageKey } = outlineNames();
    const summary = summarizeRemoval(target, index, systemDefaultProfile, courseNamesByKey, subsectionNamesByUsageKey);
    if (summary) {
      setRemovalDialogState({ target, summary, failure: null });
    }
  }, [
    isDeletingGroupOrRuleBoxOrCriterion,
    isAssociating,
    index,
    systemDefaultProfile,
    outlineNames,
    setRemovalDialogState,
  ]);

  const cancelRemoval = useCallback(() => setRemovalDialogState(null), [setRemovalDialogState]);

  const confirmRemoval = useCallback(async () => {
    const dialogState = removalDialogStateRef.current;
    const startGeneration = generationRef.current;
    if (!dialogState || confirmingGenerationRef.current === startGeneration || isAssociating) {
      return;
    }
    confirmingGenerationRef.current = startGeneration;
    const { target } = dialogState;
    setRemovalDialogState({ ...dialogState, failure: null });
    try {
      switch (target.kind) {
        case RemovalTargetKind.Criterion:
          await removeCriterion(target.criterionId, target.returnFocusTo);
          break;
        case RemovalTargetKind.RuleBox:
          await deleteRuleBox(target.groupId, target.criterionIds);
          break;
        case RemovalTargetKind.RuleGroup:
        case RemovalTargetKind.CourseGroup:
          await deleteGroup(target.groupId);
          break;
      }
      if (generationRef.current === startGeneration) {
        // Closes only a dialog from this competency. After a competency switch, an open dialog belongs to the new one.
        setRemovalDialogState(null);
      }
    } catch (error) {
      if (generationRef.current !== startGeneration) {
        // A competency switch cleared the dialog, and the failure belongs to the competency the author left.
        return;
      }
      // The error's count says how far a rule box delete got. The refetch cannot: when it fails too, React Query keeps
      // the pre-delete data, which would report a partial failure as nothing removed.
      const removedCount = target.kind === RemovalTargetKind.RuleBox && error instanceof RuleBoxDeleteError
        ? error.removedCount
        : 0;
      const cachedGroups = queryClient.getQueryData<CompetencyCriteriaGroupsResponse>(
        competencyQueryKeys.competencyCriteriaGroups(tagId, listedCourseKeys),
      );
      if (!cachedGroups || !systemDefaultProfile) {
        // The listed courses changed while the delete ran, which closed the dialog. A refetch after the delete may have
        // removed the old list's cached groups.
        return;
      }
      // After a 4xx the groups were refetched. After a 5xx or no response they were not, and the dialog is rebuilt from
      // the cached data.
      const removalDialogStateAfterFailure = buildRemovalDialogStateAfterFailure(
        target,
        removedCount,
        cachedGroups,
        systemDefaultProfile,
        outlineNames(),
      );
      if (!removalDialogStateAfterFailure) {
        // The target is gone from the data, which is the outcome the author asked for.
        setRemovalDialogState(null);
        return;
      }
      setRemovalDialogState((prev) => prev && removalDialogStateAfterFailure);
    } finally {
      if (confirmingGenerationRef.current === startGeneration) {
        confirmingGenerationRef.current = null;
      }
    }
  }, [
    isAssociating,
    generationRef,
    setRemovalDialogState,
    removeCriterion,
    deleteRuleBox,
    deleteGroup,
    queryClient,
    tagId,
    listedCourseKeys,
    systemDefaultProfile,
    outlineNames,
  ]);

  return { requestRemoval, confirmRemoval, cancelRemoval };
}
