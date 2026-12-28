import { act, renderHook, waitFor } from '@testing-library/react';
import type { QueryClient } from '@tanstack/react-query';
import type MockAdapter from 'axios-mock-adapter';

import { initializeMocks, makeWrapper } from '@src/testUtils';
import * as toastContext from '@src/generic/toast-context';
import { NOTIFICATION_MESSAGES } from '@src/constants';
import { getCourseItemApiUrl } from '@src/course-outline/data/api';
import type { UserPartitionInfoTypes } from '@src/data/types';

import { CourseUnitProvider, STATIC_FILE_NOTICES_STORAGE_KEY, useCourseUnitContext } from '../CourseUnitContext';
import { courseOutlineInfoMock, courseSectionVerticalMock, courseVerticalChildrenMock } from '../__mocks__';
import {
  getCourseOutlineInfoUrl,
  getCourseSectionVerticalApiUrl,
  getCourseVerticalChildrenApiUrl,
  postXBlockBaseApiUrl,
} from './api';
import {
  courseUnitQueryKeys,
  useConfigureUnitWithPageUpdates,
  useCourseOutlineInfo,
  useCourseSectionVertical,
  useCourseVerticalChildren,
  useMoveUnitItem,
  useRefreshCourseUnit,
  useReloadCourseUnit,
} from './apiHooks';
import { loadCourseOutlineInfo, loadCourseSectionVertical, loadCourseVerticalChildren } from './apiHooks.mock';
import { getSavingErrorMessage } from './utils';

const courseId = 'course-v1:edX+DemoX+Demo_Course';
const unitId = courseSectionVerticalMock.xblock_info.id;

let axiosMock: MockAdapter;
let queryClient: QueryClient;

const wrapper = makeWrapper({
  extraWrapper: ({ children }) => <CourseUnitProvider blockId={unitId}>{children}</CourseUnitProvider>,
});

describe('course unit apiHooks', () => {
  beforeEach(() => {
    ({ axiosMock, queryClient } = initializeMocks());
    axiosMock.onGet(getCourseSectionVerticalApiUrl(unitId)).reply(200, courseSectionVerticalMock);
  });

  describe('useCourseVerticalChildren', () => {
    it('includes the children of the groups of a content experiment', async () => {
      const groupId = 'block-v1:edX+DemoX+Demo_Course+type@vertical+block@group_a';
      const groupChild = { ...courseVerticalChildrenMock.children[0], block_id: 'group-child', name: 'Group child' };
      axiosMock.onGet(getCourseSectionVerticalApiUrl(unitId)).reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: { ...courseSectionVerticalMock.xblock_info, category: 'split_test' },
      });
      axiosMock.onGet(getCourseVerticalChildrenApiUrl(unitId)).reply(200, {
        ...courseVerticalChildrenMock,
        children: [{ ...courseVerticalChildrenMock.children[0], block_id: groupId }],
      });
      axiosMock.onGet(getCourseVerticalChildrenApiUrl(groupId)).reply(200, {
        ...courseVerticalChildrenMock,
        children: [groupChild],
      });

      const { result } = renderHook(() => useCourseVerticalChildren(unitId), { wrapper });

      await waitFor(() => expect(result.current.data?.children).toHaveLength(2));
      expect(result.current.data?.children.map((child) => child.id)).toEqual([groupId, 'group-child']);
    });
  });

  describe('useReloadCourseUnit', () => {
    const notices = { conflictingFiles: [], errorFiles: [], newFiles: ['new.png'] };

    const renderReload = () => {
      const { result } = renderHook(() => ({
        reload: useReloadCourseUnit(unitId),
        context: useCourseUnitContext(),
      }), { wrapper });
      // A component was pasted into this unit: its notices are shown, and not kept for later.
      act(() => result.current.context.setStaticFileNotices(notices));
      return result;
    };

    it('drops the notices of an earlier paste when the unit is loaded again', async () => {
      const result = renderReload();

      await act(() => result.current.reload());

      expect(result.current.context.staticFileNotices).toBeNull();
    });

    it('shows the notices of the paste that created the unit, when the unit is loaded again', async () => {
      const result = renderReload();
      const storedNotices = { conflictingFiles: [], errorFiles: [], newFiles: ['stored.png'] };
      localStorage.setItem(STATIC_FILE_NOTICES_STORAGE_KEY, JSON.stringify(storedNotices));

      await act(() => result.current.reload());

      expect(result.current.context.staticFileNotices).toEqual(storedNotices);
      expect(localStorage.getItem(STATIC_FILE_NOTICES_STORAGE_KEY)).toBeNull();
    });

    it('keeps the notices when only the children are loaded again', async () => {
      axiosMock.onGet(getCourseVerticalChildrenApiUrl(unitId)).reply(200, courseVerticalChildrenMock);
      const result = renderReload();

      await act(() => result.current.reload('children'));

      expect(result.current.context.staticFileNotices).toEqual(notices);
    });
  });

  describe('useRefreshCourseUnit', () => {
    it('refetches the unit while showing the "Saving" toast', async () => {
      const showToast = jest.spyOn(toastContext, 'showToastOutsideReact');
      const closeToast = jest.spyOn(toastContext, 'closeToastOutsideReact');
      const { result } = renderHook(() => ({
        refresh: useRefreshCourseUnit(unitId),
        // Observe the query, so that the refresh refetches it
        children: useCourseVerticalChildren(unitId),
      }), { wrapper });
      await waitFor(() => expect(result.current.children.isFetched).toBe(true));
      axiosMock.resetHistory();

      await act(() => result.current.refresh());

      expect(showToast).toHaveBeenCalledWith(NOTIFICATION_MESSAGES.saving);
      expect(closeToast).toHaveBeenCalled();
      expect(axiosMock.history.get.map((request) => request.url)).toContain(getCourseSectionVerticalApiUrl(unitId));
    });

    it('reports a failed refetch to the error alert', async () => {
      const { result } = renderHook(() => ({
        refresh: useRefreshCourseUnit(unitId),
        context: useCourseUnitContext(),
        // Observe the query, so that the refresh refetches it
        children: useCourseVerticalChildren(unitId),
      }), { wrapper });
      await waitFor(() => expect(result.current.children.isFetched).toBe(true));

      axiosMock.onGet(getCourseSectionVerticalApiUrl(unitId)).reply(500, { error: 'Server error' });
      await act(() => result.current.refresh());

      expect(result.current.context.isSavingFailed).toBe(true);
      expect(result.current.context.savingErrorMessage).toEqual('Server error');
    });
  });

  describe('useMoveUnitItem', () => {
    it('marks the course outline as stale, without loading it, after a move', async () => {
      axiosMock.onPatch(postXBlockBaseApiUrl()).reply(200, {});
      axiosMock.onGet(getCourseOutlineInfoUrl(courseId)).reply(200, courseOutlineInfoMock);
      await loadCourseOutlineInfo(queryClient, courseId);

      const { result } = renderHook(() => ({
        move: useMoveUnitItem({ courseId, unitId }),
        // The "Move" modal, still open when the move is done
        outline: useCourseOutlineInfo(courseId, true),
      }), { wrapper });
      await waitFor(() => expect(result.current.outline.isFetching).toBe(false));
      axiosMock.resetHistory();

      await act(() => result.current.move.mutateAsync({ sourceLocator: 'source', targetParentLocator: 'target' }));

      expect(JSON.parse(axiosMock.history.patch[0].data)).toEqual({
        parent_locator: 'target',
        move_source_locator: 'source',
      });
      expect(queryClient.getQueryState(courseUnitQueryKeys.courseOutlineInfo(courseId))?.isInvalidated).toBe(true);
      expect(result.current.outline.data).toBeDefined();
      expect(axiosMock.history.get.map((request) => request.url)).not.toContain(getCourseOutlineInfoUrl(courseId));
    });

    it('resolves before the unit is refetched, and closes the toast once it is', async () => {
      axiosMock.onPatch(postXBlockBaseApiUrl()).reply(200, {});
      await loadCourseSectionVertical(queryClient, unitId);
      let finishRefetch: (response: [number, object]) => void = () => {};
      axiosMock.onGet(getCourseSectionVerticalApiUrl(unitId)).reply(() =>
        new Promise((resolve) => {
          finishRefetch = resolve;
        })
      );
      const closeToast = jest.spyOn(toastContext, 'closeToastOutsideReact');

      const { result } = renderHook(() => ({
        move: useMoveUnitItem({ courseId, unitId }),
        // Observe the unit, so that the move refetches it
        unit: useCourseSectionVertical(unitId),
      }), { wrapper });

      await act(() => result.current.move.mutateAsync({ sourceLocator: 'source', targetParentLocator: 'target' }));

      // The refetch is not done yet
      expect(queryClient.isFetching({ queryKey: courseUnitQueryKeys.sectionVertical(unitId) })).toBe(1);
      expect(closeToast).not.toHaveBeenCalled();

      act(() => finishRefetch([200, courseSectionVerticalMock]));
      await waitFor(() => expect(closeToast).toHaveBeenCalled());
    });

    it('reports a failed move to the error alert', async () => {
      axiosMock.onPatch(postXBlockBaseApiUrl()).reply(400, { error: 'Cannot move' });

      const { result } = renderHook(() => ({
        move: useMoveUnitItem({ courseId, unitId }),
        context: useCourseUnitContext(),
      }), { wrapper });
      await act(async () => {
        await expect(result.current.move.mutateAsync({ sourceLocator: 'source', targetParentLocator: 'target' }))
          .rejects.toThrow('Request failed with status code 400');
      });

      expect(result.current.context.isSavingFailed).toBe(true);
      expect(result.current.context.savingErrorMessage).toEqual('Cannot move');
    });
  });

  describe('useConfigureUnitWithPageUpdates', () => {
    it('refetches the unit page queries, then calls onSuccess', async () => {
      axiosMock.onPost(getCourseItemApiUrl(unitId)).reply(200, {});
      await loadCourseSectionVertical(queryClient, unitId);
      const onSuccess = jest.fn();

      const { result } = renderHook(() => useConfigureUnitWithPageUpdates(), { wrapper });
      act(() => {
        result.current.mutate({
          unitId,
          type: 'republish',
          isVisibleToStaffOnly: true,
          groupAccess: null,
        }, { onSuccess });
      });

      await waitFor(() => expect(onSuccess).toHaveBeenCalled());
      expect(queryClient.getQueryState(courseUnitQueryKeys.sectionVertical(unitId))?.isInvalidated).toBe(true);
    });

    // Regression test for #3407: configuring a component passes the component's
    // id as `unitId`. The refresh must reload the real unit's children (so the
    // saved restriction is there when "Manage Access" is reopened), and must
    // not treat the component as a unit.
    it.each(['mutate', 'mutateAsync'] as const)(
      'refetches the unit children when a component is configured via %s',
      async (method) => {
        const componentId = courseVerticalChildrenMock.children[0].block_id;
        const restrictedChildren = JSON.parse(JSON.stringify(courseVerticalChildrenMock));
        const partitionInfo = restrictedChildren.children[0].user_partition_info;
        partitionInfo.selected_partition_index = 0;
        partitionInfo.selectable_partitions[0].groups[0].selected = true;

        axiosMock.onGet(getCourseVerticalChildrenApiUrl(unitId)).reply(200, courseVerticalChildrenMock);
        await loadCourseSectionVertical(queryClient, unitId);
        await loadCourseVerticalChildren(queryClient, unitId);

        const { result } = renderHook(
          () => ({
            configure: useConfigureUnitWithPageUpdates(),
            children: useCourseVerticalChildren(unitId),
          }),
          { wrapper },
        );
        await waitFor(() =>
          expect(result.current.children.data?.children).toHaveLength(
            courseVerticalChildrenMock.children.length,
          )
        );
        // Let the observer's mount refetch settle before counting requests and
        // switching the mock, or it would load the restricted children early.
        await waitFor(() => expect(queryClient.isFetching({ queryKey: courseUnitQueryKeys.children(unitId) })).toBe(0));
        const childrenRequestsBefore = axiosMock.history.get
          .filter(({ url }) => url === getCourseVerticalChildrenApiUrl(unitId)).length;

        // From now on the unit's children carry the saved restriction, as the
        // server returns them after the configure request succeeds.
        axiosMock.onGet(getCourseVerticalChildrenApiUrl(unitId)).reply(200, restrictedChildren);
        axiosMock.onPost(getCourseItemApiUrl(componentId)).reply(200, {});

        const variables = {
          unitId: componentId,
          type: 'republish' as const,
          isVisibleToStaffOnly: false,
          groupAccess: { 970807507: [1959537066] },
        };
        if (method === 'mutateAsync') {
          await act(async () => {
            await result.current.configure.mutateAsync(variables);
          });
        } else {
          act(() => {
            result.current.configure.mutate(variables);
          });
        }

        await waitFor(() => {
          const configured = result.current.children.data?.children
            .find((child) => child.blockId === componentId) as
              | { userPartitionInfo: UserPartitionInfoTypes; }
              | undefined;
          expect(configured?.userPartitionInfo.selectedPartitionIndex).toBe(0);
          expect(
            configured?.userPartitionInfo.selectablePartitions[0].groups[0].selected,
          ).toBe(true);
        });
        // The children were re-read for the unit, not for the component.
        expect(
          axiosMock.history.get
            .filter(({ url }) => url === getCourseVerticalChildrenApiUrl(unitId)).length,
        )
          .toBeGreaterThan(childrenRequestsBefore);
        expect(axiosMock.history.get
          .some(({ url }) => url === getCourseVerticalChildrenApiUrl(componentId))).toBe(false);
        expect(queryClient.getQueryState(courseUnitQueryKeys.unit(componentId))).toBeUndefined();
      },
    );
  });
});

describe('getSavingErrorMessage', () => {
  it('reads the message that the XBlock iframe reports', () => {
    const error = { customAttributes: { httpErrorResponseData: JSON.stringify({ error: 'From the iframe' }) } };
    expect(getSavingErrorMessage(error)).toEqual('From the iframe');
  });

  it('reads the message of a failed request', () => {
    expect(getSavingErrorMessage({ response: { data: { error: 'From the request' } } })).toEqual('From the request');
  });

  it('returns nothing when there is no message', () => {
    expect(getSavingErrorMessage({ response: { data: {} } })).toBeUndefined();
    expect(getSavingErrorMessage(undefined)).toBeUndefined();
  });
});
