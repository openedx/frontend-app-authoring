import { AxiosError } from 'axios';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authoringKey } from '@src/queryClient';

import {
  getDiscussionsProviders,
  getDiscussionsSettings,
  postDiscussionsSettings,
  type DiscussionsProviders,
  type DiscussionsSettings,
  type DiscussionsSettingsInput,
} from './api';

export const discussionsQueryKeys = {
  all: authoringKey('discussions'),
  course: (courseId: string) => [...discussionsQueryKeys.all, courseId] as const,
  providers: (courseId: string) => [...discussionsQueryKeys.course(courseId), 'providers'] as const,
  /** Without a `providerId`, this is the settings of the provider the course currently uses. */
  settings: (courseId: string, providerId?: string | null) => (
    [...discussionsQueryKeys.course(courseId), 'settings', providerId || null] as const
  ),
};

/**
 * The queries below are only used inside the discussions settings modal, and
 * are dropped from the cache as soon as nothing there uses them. So opening the
 * modal always loads them again: the same course fields can be changed from
 * Advanced Settings, and a form seeded from an old copy would save it back.
 */
const dropWhenUnused = { gcTime: 0 };

/**
 * The discussion providers available to a course, their features, and which
 * one the course uses. Saving the settings invalidates it, since that can
 * change the provider in use.
 */
export const useDiscussionsProviders = (courseId: string) => (
  useQuery<DiscussionsProviders, AxiosError>({
    queryKey: discussionsQueryKeys.providers(courseId),
    queryFn: () => getDiscussionsProviders(courseId),
    ...dropWhenUnused,
  })
);

/**
 * The discussion settings of a course for the given provider, or for the
 * provider in use if none is given. Saving the settings invalidates it.
 */
export const useDiscussionsSettings = (courseId: string, providerId?: string | null) => (
  useQuery<DiscussionsSettings, AxiosError>({
    queryKey: discussionsQueryKeys.settings(courseId, providerId),
    queryFn: () => getDiscussionsSettings(courseId, providerId),
    ...dropWhenUnused,
  })
);

export interface SaveDiscussionsSettingsVariables {
  appId: string;
  values: DiscussionsSettingsInput;
}

/**
 * Save the discussion settings of a course, which also makes `appId` the
 * provider in use. Invalidates every discussions query of the course.
 *
 * There is no "Saving" toast here: the buttons that trigger a save show their
 * own pending state.
 */
export const useSaveDiscussionsSettings = (courseId: string) => {
  const queryClient = useQueryClient();
  return useMutation<DiscussionsSettings, AxiosError, SaveDiscussionsSettingsVariables>({
    mutationFn: ({ appId, values }) => postDiscussionsSettings(courseId, appId, values),
    // Not awaited: whoever saved goes on (and usually closes the modal) as soon as the save is in.
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: discussionsQueryKeys.course(courseId) });
    },
  });
};
