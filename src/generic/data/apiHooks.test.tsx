import React from 'react';
import { initializeMockApp } from '@edx/frontend-platform';
import { getAuthenticatedHttpClient } from '@edx/frontend-platform/auth';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import MockAdapter from 'axios-mock-adapter';

import * as toastContext from '@src/generic/toast-context';

import {
  getCourseRerunUrl,
  getCreateOrRerunCourseUrl,
  getOrganizationsUrl,
  getTagsCountApiUrl,
} from './api';
import {
  useContentTagsCount,
  useCourseRerunData,
  useCreateOrRerunCourse,
  useCreateOrRerunCourseStatus,
  useOrganizationListData,
  useSavingMutation,
} from './apiHooks';

let axiosMock;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
  },
});

const wrapper = ({ children }) => (
  <QueryClientProvider client={queryClient}>
    {children}
  </QueryClientProvider>
);

describe('useContentTagsCount', () => {
  beforeEach(() => {
    initializeMockApp({
      authenticatedUser: {
        userId: 3,
        username: 'abc123',
        administrator: true,
        roles: [],
      },
    });
    axiosMock = new MockAdapter(getAuthenticatedHttpClient());
  });

  afterEach(() => {
    jest.clearAllMocks();
    axiosMock.restore();
  });

  it('should return success response', async () => {
    const courseId = 'course-v1:edX+TestX+Test_Course_SUCCESS';
    axiosMock.onGet(getTagsCountApiUrl(courseId)).reply(200, { [courseId]: 10 });

    const hook = renderHook(() => useContentTagsCount(courseId), { wrapper });
    await waitFor(() => {
      expect(hook.result.current.isLoading).toBeFalsy();
    });

    const { data, isSuccess } = hook.result.current;

    expect(axiosMock.history.get[0].url).toEqual(getTagsCountApiUrl(courseId));
    expect(isSuccess).toEqual(true);
    expect(data).toEqual(10);
  });

  it('should return failure response', async () => {
    const courseId = 'course-v1:edX+TestX+Test_Course_FAILURE';
    axiosMock.onGet(getTagsCountApiUrl(courseId)).reply(500, 'error');

    const hook = renderHook(() => useContentTagsCount(courseId), { wrapper });
    await waitFor(() => {
      expect(hook.result.current.isLoading).toBeFalsy();
    });
    const { isSuccess } = hook.result.current;

    expect(axiosMock.history.get[0].url).toEqual(getTagsCountApiUrl(courseId));
    expect(isSuccess).toEqual(false);
  });

  it('should use an wildcard if a block is provided', async () => {
    const blockId = 'block-v1:edX+TestX+Test_Course+type@chapter+block@123';
    const pattern = 'block-v1:edX+TestX+Test_Course*';
    axiosMock.onGet(getTagsCountApiUrl(pattern)).reply(200, {
      [blockId]: 10,
      'block-v1:edX+TestX+Test_Course+type@chapter+block@another_block': 5,
    });

    const hook = renderHook(() => useContentTagsCount(blockId), { wrapper });
    await waitFor(() => {
      expect(hook.result.current.isLoading).toBeFalsy();
    });

    const { data, isSuccess } = hook.result.current;

    expect(axiosMock.history.get[0].url).toEqual(getTagsCountApiUrl(pattern));
    expect(isSuccess).toEqual(true);
    expect(data).toEqual(10);
  });

  it('shouldnt call api if no pattern is provided', () => {
    const hook = renderHook(() => useContentTagsCount(undefined), { wrapper });

    hook.rerender();

    const { isSuccess } = hook.result.current;

    expect(axiosMock.history.get.length).toEqual(0);
    expect(isSuccess).toEqual(false);
  });
});

describe('course creation hooks', () => {
  beforeEach(() => {
    initializeMockApp({
      authenticatedUser: {
        userId: 3,
        username: 'abc123',
        administrator: true,
        roles: [],
      },
    });
    axiosMock = new MockAdapter(getAuthenticatedHttpClient());
    queryClient.clear();
  });

  afterEach(() => {
    axiosMock.restore();
  });

  it('useOrganizationListData does not load the organizations when disabled', async () => {
    axiosMock.onGet(getOrganizationsUrl()).reply(200, ['edX']);
    const disabled = renderHook(() => useOrganizationListData(false), { wrapper });
    expect(disabled.result.current.fetchStatus).toBe('idle');
    expect(axiosMock.history.get.length).toEqual(0);

    const enabled = renderHook(() => useOrganizationListData(), { wrapper });
    await waitFor(() => expect(enabled.result.current.data).toEqual(['edX']));
  });

  it('useCourseRerunData loads the source course of a rerun', async () => {
    const courseId = 'course-v1:edX+DemoX+Demo_Course';
    axiosMock.onGet(getCourseRerunUrl(courseId)).reply(200, {
      display_name: 'Demo',
      org: 'edX',
      number: 'DemoX',
      run: '1',
    });
    const { result } = renderHook(() => useCourseRerunData(courseId), { wrapper });
    await waitFor(() =>
      expect(result.current.data).toEqual({
        displayName: 'Demo',
        org: 'edX',
        number: 'DemoX',
        run: '1',
      })
    );
  });

  it('useCreateOrRerunCourseStatus follows the create or rerun mutation', async () => {
    axiosMock.onPost(getCreateOrRerunCourseUrl()).replyOnce(500);
    axiosMock.onPost(getCreateOrRerunCourseUrl()).reply(200, { url: '/course/new' });
    const { result } = renderHook(() => ({
      mutation: useCreateOrRerunCourse(),
      status: useCreateOrRerunCourseStatus(),
    }), { wrapper });
    expect(result.current.status).toEqual({ isPending: false, isError: false });

    const courseData = {
      displayName: 'New',
      org: 'edX',
      number: '1',
      run: '1',
    };
    result.current.mutation.mutate(courseData);
    await waitFor(() => expect(result.current.status).toEqual({ isPending: false, isError: true }));

    result.current.mutation.mutate(courseData);
    await waitFor(() => expect(result.current.mutation.isSuccess).toBe(true));
    expect(result.current.status).toEqual({ isPending: false, isError: false });
    expect(result.current.mutation.data).toEqual({ url: '/course/new' });
  });
});

describe('useSavingMutation', () => {
  let showToast: jest.SpyInstance;
  let closeToast: jest.SpyInstance;

  beforeEach(() => {
    showToast = jest.spyOn(toastContext, 'showToastOutsideReact').mockImplementation(() => {});
    closeToast = jest.spyOn(toastContext, 'closeToastOutsideReact').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows a toast while saving, then closes it and calls onSuccess', async () => {
    const onSuccess = jest.fn();
    const { result } = renderHook(
      () => useSavingMutation(async (value: number) => value * 2, onSuccess, 'Deleting'),
      { wrapper },
    );

    result.current.mutate(2);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toBe(4);
    expect(showToast).toHaveBeenCalledWith('Deleting');
    expect(closeToast).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });

  it('closes the toast and skips onSuccess when saving fails', async () => {
    const onSuccess = jest.fn();
    const failingSave = () => Promise.reject(new Error('nope'));
    const { result } = renderHook(
      () => useSavingMutation(failingSave, onSuccess),
      { wrapper },
    );

    result.current.mutate(undefined);
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(showToast).toHaveBeenCalledWith('Saving');
    expect(closeToast).toHaveBeenCalledTimes(1);
    expect(onSuccess).not.toHaveBeenCalled();
  });
});
