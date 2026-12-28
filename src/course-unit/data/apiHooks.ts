import { useCallback } from 'react';
import {
  DefaultError,
  useMutation,
  UseMutationOptions,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { NOTIFICATION_MESSAGES, COURSE_BLOCK_NAMES } from '@src/constants';
import { createCourseXblock, type CreateCourseXBlockType } from '@src/course-outline/data/api';
import { useConfigureUnit } from '@src/course-outline/data/apiHooks';
import { ConfigureUnitData } from '@src/course-outline/data/types';
import { useReloadStaticFileNotices, useSavingErrorHandlers } from '@src/course-unit/CourseUnitContext';
import { closeToastOutsideReact, showToastOutsideReact } from '@src/generic/toast-context';
import { ParentIds } from '@src/generic/types';

import {
  acceptLibraryBlockChanges,
  deleteUnitItem,
  duplicateUnitItem,
  editUnitDisplayName,
  getCourseOutlineInfo,
  getUnitPageChildren,
  getVerticalData,
  ignoreLibraryBlockChanges,
  patchUnitItem,
} from './api';
import type { CourseSectionVerticalData } from './types';

export const courseUnitQueryKeys = {
  all: ['courseUnit'] as const,
  /** Everything loaded for the unit pages */
  units: () => [...courseUnitQueryKeys.all, 'unit'] as const,
  /** Everything loaded for the page of one unit (or other container) */
  unit: (unitId: string) => [...courseUnitQueryKeys.units(), unitId] as const,
  sectionVertical: (unitId: string) => [...courseUnitQueryKeys.unit(unitId), 'sectionVertical'] as const,
  /** The children of a unit, both as a unit and as a content experiment */
  children: (unitId: string) => [...courseUnitQueryKeys.unit(unitId), 'children'] as const,
  childrenAs: (unitId: string, isSplitTestType: boolean) =>
    [...courseUnitQueryKeys.children(unitId), { isSplitTestType }] as const,
  courseOutlineInfo: (courseId: string) => [...courseUnitQueryKeys.all, 'courseOutlineInfo', courseId] as const,
};

/**
 * Options for the page-level observers of the unit queries.
 *
 * The unit page loads its data fresh every time a unit is opened, since it can be changed
 * elsewhere (the course outline, the XBlock iframe, another tab). Other components of the page
 * read the same queries with the default options, so they don't trigger more requests.
 */
export const unitPageQueryOptions = {
  staleTime: 0,
  refetchOnWindowFocus: false,
  retryOnMount: true,
} as const;

/**
 * Options for the other observers of the unit queries.
 *
 * The page shows its spinner while a unit query loads, and that unmounts the components in it.
 * If they tried a failed query again when mounted, the page would never stop loading.
 */
const unitComponentQueryOptions = {
  retryOnMount: false,
} as const;

type UnitQueryOptions = Partial<typeof unitPageQueryOptions>;

/**
 * The data of the unit page: the unit itself, its ancestors, its subsection's units, and the
 * component templates.
 */
export const useCourseSectionVertical = (unitId?: string, options: UnitQueryOptions = {}) =>
  useQuery({
    queryKey: courseUnitQueryKeys.sectionVertical(unitId!),
    queryFn: () => getVerticalData(unitId!),
    enabled: !!unitId,
    ...unitComponentQueryOptions,
    ...options,
  });

const selectXBlockInfo = (data: CourseSectionVerticalData) => data.xblockInfo;

/**
 * The unit's own XBlock data (status, ancestors, permissions and settings), from the
 * same query as `useCourseSectionVertical()`.
 */
export const useCourseUnitXBlockInfo = (unitId?: string) =>
  useQuery({
    queryKey: courseUnitQueryKeys.sectionVertical(unitId!),
    queryFn: () => getVerticalData(unitId!),
    enabled: !!unitId,
    select: selectXBlockInfo,
    ...unitComponentQueryOptions,
  });

/**
 * The children of the unit page's container. For a content experiment, the children of its
 * groups are included.
 */
export const useCourseVerticalChildren = (unitId?: string, options: UnitQueryOptions = {}) => {
  const { data: xblockInfo } = useCourseUnitXBlockInfo(unitId);
  const isSplitTestType = xblockInfo?.category === COURSE_BLOCK_NAMES.splitTest.id;
  return useQuery({
    queryKey: courseUnitQueryKeys.childrenAs(unitId!, isSplitTestType),
    queryFn: () => getUnitPageChildren(unitId!, isSplitTestType),
    enabled: !!unitId,
    ...unitComponentQueryOptions,
    ...options,
  });
};

/**
 * The course outline, as the "Move" modal shows it. Only loaded while `enabled`.
 *
 * A move marks it as stale, so it's loaded again when the modal is next opened. `isReloading`
 * is set meanwhile, so that the modal doesn't show the outline from before the move.
 */
export const useCourseOutlineInfo = (courseId: string, enabled: boolean) => {
  const queryClient = useQueryClient();
  const queryKey = courseUnitQueryKeys.courseOutlineInfo(courseId);
  const query = useQuery({
    queryKey,
    queryFn: () => getCourseOutlineInfo(courseId),
    enabled,
  });
  const isReloading = query.isFetching && !!queryClient.getQueryState(queryKey)?.isInvalidated;
  return { ...query, isReloading };
};

/**
 * Refetch the unit's data in the background.
 */
export const useInvalidateCourseUnit = (unitId: string) => {
  const queryClient = useQueryClient();
  return useCallback(
    () => queryClient.invalidateQueries({ queryKey: courseUnitQueryKeys.unit(unitId) }),
    [queryClient, unitId],
  );
};

/**
 * Drop the unit's data and load it again, the same as opening the page.
 *
 * The page shows its spinner meanwhile, so everything in it is mounted again, the XBlock
 * iframe included. Use it where the iframe has to show what changed outside of it.
 *
 * Like opening the page, loading the unit itself again (but not just its children) also drops
 * the notices of an earlier paste, so that an alert the user closed doesn't show up again.
 */
export const useReloadCourseUnit = (unitId: string) => {
  const queryClient = useQueryClient();
  const reloadStaticFileNotices = useReloadStaticFileNotices();
  return useCallback(
    (what: 'sectionVertical' | 'children' = 'sectionVertical') => {
      if (what === 'sectionVertical') {
        reloadStaticFileNotices();
      }
      return queryClient.resetQueries({ queryKey: courseUnitQueryKeys[what](unitId) });
    },
    [queryClient, unitId, reloadStaticFileNotices],
  );
};

/**
 * Refetch the unit's data after something changed it inside the XBlock iframe (or in the
 * editor of another tab), showing the "Saving" toast meanwhile.
 */
export const useRefreshCourseUnit = (unitId: string) => {
  const queryClient = useQueryClient();
  const { reportSavingError, clearSavingError } = useSavingErrorHandlers();
  return useCallback(async () => {
    clearSavingError();
    showToastOutsideReact(NOTIFICATION_MESSAGES.saving);
    try {
      await queryClient.invalidateQueries(
        { queryKey: courseUnitQueryKeys.unit(unitId) },
        { throwOnError: true },
      );
    } catch (error) {
      reportSavingError(error);
    } finally {
      closeToastOutsideReact();
    }
  }, [queryClient, unitId, reportSavingError, clearSavingError]);
};

/**
 * Like `useSavingMutation()`, but it also reports its failure to the unit page's error alert.
 *
 * Use `onSuccess` to refetch what the mutation changed. The "Saving" toast (or the given
 * `notification`) stays until that refetch is done.
 *
 * By default, the mutation resolves (and its per-call callbacks run) after the refetch. With
 * `resolveBeforeRefetch`, it resolves as soon as the request succeeds, and the refetch goes on
 * in the background. Use it where the XBlock iframe has to hear about the change right away.
 * (`useSavingMutation()` can't do this: it closes its toast as soon as the mutation resolves.)
 */
const useUnitSavingMutation = <TData, TVariables>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  onSuccess: () => Promise<unknown> | void,
  notification: string = NOTIFICATION_MESSAGES.saving,
  { resolveBeforeRefetch = false }: { resolveBeforeRefetch?: boolean; } = {},
) => {
  const { reportSavingError, clearSavingError } = useSavingErrorHandlers();
  return useMutation({
    mutationFn: async (variables: TVariables) => {
      clearSavingError();
      try {
        return await mutationFn(variables);
      } catch (error) {
        reportSavingError(error);
        throw error;
      }
    },
    onMutate: () => showToastOutsideReact(notification),
    onSuccess: async () => {
      const refetch = (async () => {
        try {
          await onSuccess();
        } finally {
          closeToastOutsideReact();
        }
      })();
      if (!resolveBeforeRefetch) {
        await refetch;
      }
    },
    onError: () => closeToastOutsideReact(),
  });
};

/**
 * Rename the unit.
 */
export const useEditUnitDisplayName = (unitId: string) => {
  const invalidateUnit = useInvalidateCourseUnit(unitId);
  return useUnitSavingMutation(
    (displayName: string) => editUnitDisplayName(unitId, displayName),
    invalidateUnit,
  );
};

/**
 * Create a block, or paste one from the clipboard, in the unit page's container (or, for a
 * new unit, in its subsection). Pass `NOTIFICATION_MESSAGES.pasting` for pastes.
 *
 * Resolves to Studio's response, as is: the XBlock iframe expects it that way.
 */
export const useCreateCourseXBlock = (unitId: string, notification: string = NOTIFICATION_MESSAGES.adding) => {
  const queryClient = useQueryClient();
  return useUnitSavingMutation(
    (body: CreateCourseXBlockType) => createCourseXblock(body),
    () => queryClient.invalidateQueries({ queryKey: courseUnitQueryKeys.children(unitId) }),
    notification,
  );
};

/**
 * Delete a component of the unit.
 *
 * Resolves as soon as the component is deleted, and refetches the unit in the background.
 * A caller that loads the children again itself (with `useReloadCourseUnit()`) passes
 * `refetchChildren: false`, so that they are not loaded twice.
 */
export const useDeleteUnitItem = (unitId: string, { refetchChildren = true } = {}) => {
  const queryClient = useQueryClient();
  return useUnitSavingMutation(
    (xblockId: string) => deleteUnitItem(xblockId),
    () =>
      queryClient.invalidateQueries({
        queryKey: refetchChildren ? courseUnitQueryKeys.unit(unitId) : courseUnitQueryKeys.sectionVertical(unitId),
      }),
    NOTIFICATION_MESSAGES.deleting,
    { resolveBeforeRefetch: true },
  );
};

/**
 * Duplicate a component of the unit.
 *
 * Resolves as soon as the copy is made, and refetches the unit in the background.
 */
export const useDuplicateUnitItem = (unitId: string) => {
  const invalidateUnit = useInvalidateCourseUnit(unitId);
  return useUnitSavingMutation(
    (xblockId: string) => duplicateUnitItem(unitId, xblockId),
    invalidateUnit,
    NOTIFICATION_MESSAGES.duplicating,
    { resolveBeforeRefetch: true },
  );
};

/**
 * Move a component of the unit to another parent (or back, to undo a move).
 * Pass `NOTIFICATION_MESSAGES.undoMoving` for undos.
 *
 * Resolves as soon as the component is moved, and refetches the unit in the background.
 */
export const useMoveUnitItem = (
  { courseId, unitId }: { courseId: string; unitId: string; },
  notification: string = NOTIFICATION_MESSAGES.moving,
) => {
  const queryClient = useQueryClient();
  return useUnitSavingMutation(
    ({ sourceLocator, targetParentLocator }: { sourceLocator: string; targetParentLocator: string; }) =>
      patchUnitItem(sourceLocator, targetParentLocator),
    () => {
      // The outline changed. It is not refetched now: the "Move" modal may still be open (it
      // closes once the move resolves), and it loads the outline again when it's next opened.
      void queryClient.invalidateQueries({
        queryKey: courseUnitQueryKeys.courseOutlineInfo(courseId),
        refetchType: 'none',
      });
      return queryClient.invalidateQueries({ queryKey: courseUnitQueryKeys.unit(unitId) });
    },
    notification,
    { resolveBeforeRefetch: true },
  );
};

/**
 * Hook that provides a "mutation" that can be used to accept library block changes.
 */
export const useAcceptLibraryBlockChanges = () =>
  useMutation({
    mutationFn: acceptLibraryBlockChanges,
  });

/**
 * Hook that provides a "mutation" that can be used to ignore library block changes.
 */
export const useIgnoreLibraryBlockChanges = () =>
  useMutation({
    mutationFn: ignoreLibraryBlockChanges,
  });

/**
 * Wrapper around useConfigureUnit that also refreshes the unit page.
 *
 * The configured block may be the unit or one of its components: `unitId` in the
 * mutation variables is that block's id (it is the id the configure request is
 * posted to), so it must never be used as the unit's query key. Instead this
 * refetches every unit page query in use, which reloads the real unit's data
 * and children -- including a component's just-saved group access, so that
 * reopening its "Manage Access" dialog shows the saved restriction (#3407).
 *
 * Both `mutate` and `mutateAsync` are wrapped: spreading the mutation alone
 * would leave `mutateAsync` able to save without refreshing the page.
 */
export const useConfigureUnitWithPageUpdates = () => {
  const mutationFn = useConfigureUnit();
  const queryClient = useQueryClient();
  const withPageUpdates = (
    options?: UseMutationOptions<
      object,
      DefaultError,
      ConfigureUnitData & ParentIds
    >,
  ): UseMutationOptions<object, DefaultError, ConfigureUnitData & ParentIds> => ({
    ...options,
    onSuccess: async (...onMutateArgs) => {
      await queryClient.invalidateQueries({ queryKey: courseUnitQueryKeys.units() });
      options?.onSuccess?.(...onMutateArgs);
    },
  });
  return {
    ...mutationFn,
    mutate: (
      mutationArgs: ConfigureUnitData & ParentIds,
      options?: UseMutationOptions<
        object,
        DefaultError,
        ConfigureUnitData & ParentIds
      >,
    ) => mutationFn.mutate(mutationArgs, withPageUpdates(options)),
    mutateAsync: (
      mutationArgs: ConfigureUnitData & ParentIds,
      options?: UseMutationOptions<
        object,
        DefaultError,
        ConfigureUnitData & ParentIds
      >,
    ) => mutationFn.mutateAsync(mutationArgs, withPageUpdates(options)),
  };
};
