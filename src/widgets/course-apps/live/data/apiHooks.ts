import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { AxiosError } from 'axios';

import { authoringKey } from '@src/queryClient';
import {
  getLiveConfiguration,
  getLiveProviders,
  LiveConfigurationFormValues,
  LiveProviders,
  LiveSettings,
  postLiveConfiguration,
} from './api';

export const liveQueryKeys = {
  all: authoringKey('courseAppLive'),
  course: (courseId: string) => [...liveQueryKeys.all, courseId] as const,
  providers: (courseId: string) => [...liveQueryKeys.course(courseId), 'providers'] as const,
  configuration: (courseId: string) => [...liveQueryKeys.course(courseId), 'configuration'] as const,
};

/**
 * The queries below are only used inside the live settings modal, and are dropped from the cache
 * as soon as it closes. So opening the modal always loads them again: the settings (whether live
 * is enabled, for instance) can be changed from another tab or by another user, and a form seeded
 * from an old copy would save it back. While the modal is open they are not refetched, so a form
 * the user is editing is not reset.
 */
const dropWhenUnused = { gcTime: 0 };

/**
 * Fetch the live providers available to the course, and which one is active.
 */
export const useLiveProviders = (courseId: string) => (
  useQuery<LiveProviders, AxiosError>({
    queryKey: liveQueryKeys.providers(courseId),
    queryFn: () => getLiveProviders(courseId),
    ...dropWhenUnused,
  })
);

/**
 * Fetch the live provider settings for the course.
 */
export const useLiveConfiguration = (courseId: string) => (
  useQuery<LiveSettings, AxiosError>({
    queryKey: liveQueryKeys.configuration(courseId),
    queryFn: () => getLiveConfiguration(courseId),
    ...dropWhenUnused,
  })
);

/**
 * Save the live provider settings for the course.
 */
export const useSaveLiveConfiguration = (courseId: string) => {
  const queryClient = useQueryClient();
  return useMutation<LiveSettings, AxiosError, LiveConfigurationFormValues>({
    mutationFn: (values) => postLiveConfiguration(courseId, values),
    // Mark the providers (the active one may have changed) and the settings as stale, whether or not
    // the save worked: the settings modal may have changed the course app status just before. They
    // are not refetched right away, so that a failed save doesn't reset the form while the user is
    // still editing it. (A successful save closes the modal, which drops them anyway.)
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: liveQueryKeys.course(courseId),
        refetchType: 'none',
      }),
  });
};
