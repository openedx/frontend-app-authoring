import { useCallback } from 'react';
import { camelCase, isEmpty } from 'lodash';
import type { AxiosError } from 'axios';
import { camelCaseObject, getSiteConfig } from '@openedx/frontend-base';
import {
  queryOptions,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
  type QueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';

import { RequestStatus } from '@src/data/constants';
import { authoringKey } from '@src/queryClient';

import {
  addThumbnail,
  addVideo,
  deleteTranscript,
  deleteTranscriptPreferences,
  deleteVideo,
  downloadTranscript,
  fetchVideoList,
  getDownload,
  getVideos,
  getVideoUsagePaths,
  sendVideoUploadStatus,
  setTranscriptCredentials,
  setTranscriptPreferences,
  uploadTranscript,
  uploadVideo,
  type ApiVideo,
  type SelectedVideoRow,
  type TranscriptCredentials,
  type TranscriptPreferences,
  type UploadTranscriptRequest,
  type VideosPageSettings,
  type VideoUsageLocation,
} from './api';
import { updateFileValues } from './utils';

/** A video as the page shows it: the server's fields plus the ones `updateFileValues()` adds. */
export interface Video extends ApiVideo {
  id: string;
  displayName: string;
  wrapperType: string;
  dateAdded: string;
  thumbnail?: string | null;
  transcripts: string[];
  transcriptStatus: 'transcribed' | 'notTranscribed';
  /** `null` until the usage of the video is known. */
  usageLocations: VideoUsageLocation[] | null;
  activeStatus: 'active' | 'inactive';
}

export interface VideosPageData {
  videos: Video[];
  pageSettings: VideosPageSettings;
}

export interface VideoUsage {
  id: string;
  usageLocations: VideoUsageLocation[];
}

export const videosQueryKeys = {
  all: authoringKey('videos'),
  course: (courseId: string) => [...videosQueryKeys.all, courseId] as const,
  /** The videos of a course and the page settings: one endpoint returns both. */
  page: (courseId: string) => [...videosQueryKeys.course(courseId), 'page'] as const,
  /** Where one video is used in the course. */
  usage: (courseId: string, videoId: string) => [...videosQueryKeys.course(courseId), 'usage', videoId] as const,
};

const getVideosPageData = async (courseId: string): Promise<VideosPageData> => {
  const { previousUploads, ...pageSettings } = await getVideos(courseId);
  return {
    videos: isEmpty(previousUploads) ? [] : updateFileValues(previousUploads),
    pageSettings,
  };
};

const videosPageQuery = (courseId: string) =>
  queryOptions<VideosPageData, AxiosError>({
    queryKey: videosQueryKeys.page(courseId),
    queryFn: () => getVideosPageData(courseId),
  });

const selectVideos = (data: VideosPageData) => data.videos;
const selectPageSettings = (data: VideosPageData) => data.pageSettings;

/**
 * The videos of a course together with the videos page settings.
 *
 * The videos page mounts this with `refetchOnMount: 'always'`, so opening the
 * page always loads a fresh list (new videos may have finished processing in
 * the meantime). Other components use `useCourseVideos()` and
 * `useVideosPageSettings()`, which read the same cache entry and do not
 * refetch it. Mutations below update the entry in place.
 */
export const useVideosPage = (courseId: string, options: { refetchOnMount?: boolean | 'always'; } = {}) =>
  useQuery({ ...videosPageQuery(courseId), ...options });

/** The videos of a course. See `useVideosPage()`. */
export const useCourseVideos = (courseId: string) => useQuery({ ...videosPageQuery(courseId), select: selectVideos });

/**
 * The settings of the videos page: upload limits, thumbnail settings, and the
 * course's transcript settings, credentials and preferences. See `useVideosPage()`.
 */
export const useVideosPageSettings = (courseId: string) =>
  useQuery({ ...videosPageQuery(courseId), select: selectPageSettings });

/**
 * The `RequestStatus` the shared files table components expect, derived from
 * the state of the videos page query.
 */
export const getVideosPageLoadStatus = (
  query: Pick<UseQueryResult<unknown, AxiosError>, 'isPending' | 'isError' | 'failureReason'>,
) => {
  if (query.failureReason?.response?.status === 403) {
    return RequestStatus.DENIED;
  }
  if (query.isError) {
    return RequestStatus.FAILED;
  }
  if (query.isPending) {
    return RequestStatus.IN_PROGRESS;
  }
  return RequestStatus.SUCCESSFUL;
};

const videoUsageQuery = (courseId: string, videoId: string) =>
  queryOptions<VideoUsage, AxiosError>({
    queryKey: videosQueryKeys.usage(courseId, videoId),
    queryFn: async () => {
      const { usageLocations } = await getVideoUsagePaths({ courseId, videoId });
      return { id: videoId, usageLocations };
    },
  });

const combineUsage = (results: UseQueryResult<VideoUsage, AxiosError>[]) => {
  const usageById: Record<string, VideoUsage> = {};
  results.forEach(({ data }) => {
    if (data) {
      usageById[data.id] = data;
    }
  });
  return { usageById, isPending: results.some(result => result.isPending) };
};

/**
 * Where each of the given videos is used. Refetched every time the videos
 * table mounts, like the list itself; `useRefreshVideoUsage()` refetches one.
 */
export const useVideosUsage = (courseId: string, videoIds: string[]) =>
  useQueries({
    queries: videoIds.map(videoId => ({
      ...videoUsageQuery(courseId, videoId),
      refetchOnMount: 'always' as const,
    })),
    combine: combineUsage,
  });

/** Where one video is used. Shares its cache entry with `useVideosUsage()`. */
export const useVideoUsage = (courseId: string, videoId?: string) =>
  useQuery({ ...videoUsageQuery(courseId, videoId ?? ''), enabled: !!videoId });

/** Returns a function that refetches where a video is used. */
export const useRefreshVideoUsage = (courseId: string) => {
  const queryClient = useQueryClient();
  return useCallback(
    (videoId: string) => queryClient.invalidateQueries({ queryKey: videosQueryKeys.usage(courseId, videoId) }),
    [queryClient, courseId],
  );
};

/**
 * Update the videos page cache entry in place, if it is loaded.
 *
 * The mutations below do this instead of invalidating the entry: it is one unpaged response with
 * every video in the course, so fetching it again after each upload, thumbnail or transcript change
 * would be slow for large courses, and the videos page fetches it again every time it is opened
 * anyway.
 */
const updatePageData = (
  queryClient: QueryClient,
  courseId: string,
  update: (data: VideosPageData) => VideosPageData,
) => {
  queryClient.setQueryData<VideosPageData>(
    videosQueryKeys.page(courseId),
    (data) => (data ? update(data) : data),
  );
};

const updateVideo = (
  queryClient: QueryClient,
  courseId: string,
  videoId: string,
  update: (video: Video) => Partial<Video>,
) =>
  updatePageData(queryClient, courseId, (data) => ({
    ...data,
    videos: data.videos.map(video => (video.id === videoId ? { ...video, ...update(video) } : video)),
  }));

const updatePageSettings = (
  queryClient: QueryClient,
  courseId: string,
  update: (pageSettings: VideosPageSettings) => Partial<VideosPageSettings>,
) =>
  updatePageData(queryClient, courseId, (data) => ({
    ...data,
    pageSettings: { ...data.pageSettings, ...update(data.pageSettings) },
  }));

const withTranscripts = (transcripts: string[]): Partial<Video> => ({
  transcripts,
  transcriptStatus: transcripts.length > 0 ? 'transcribed' : 'notTranscribed',
});

export const useDeleteVideo = (courseId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (videoId: string) => deleteVideo(courseId, videoId),
    onSuccess: (_data, videoId) => {
      updatePageData(queryClient, courseId, (data) => ({
        ...data,
        videos: data.videos.filter(video => video.id !== videoId),
      }));
      queryClient.removeQueries({ queryKey: videosQueryKeys.usage(courseId, videoId) });
    },
  });
};

export const useAddVideoThumbnail = (courseId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ videoId, file }: { videoId: string; file: Blob; }) => addThumbnail({ courseId, videoId, file }),
    onSuccess: ({ imageUrl }, { videoId }) => {
      const thumbnail = imageUrl.startsWith('/') ? `${getSiteConfig().cmsBaseUrl}${imageUrl}` : imageUrl;
      updateVideo(queryClient, courseId, videoId, () => ({ thumbnail }));
    },
  });
};

/** Downloads the selected videos. Resolves to the list of problems found, if any. */
export const useDownloadVideos = (courseId: string) =>
  useMutation({
    mutationFn: (selectedRows: SelectedVideoRow[]) => getDownload(selectedRows, courseId),
  });

export const useDeleteVideoTranscript = (courseId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteTranscript,
    onSuccess: (_data, { videoId, language }) => {
      updateVideo(
        queryClient,
        courseId,
        videoId,
        (video) => withTranscripts(video.transcripts.filter(transcript => transcript !== language)),
      );
    },
  });
};

export const useDownloadVideoTranscript = () => useMutation({ mutationFn: downloadTranscript });

/**
 * Upload a transcript. With an empty `language` it adds `newLanguage`;
 * otherwise it replaces the `language` transcript with `newLanguage`.
 */
export const useUploadVideoTranscript = (courseId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: UploadTranscriptRequest) => uploadTranscript(request),
    onSuccess: (_data, { videoId, language, newLanguage }) => {
      updateVideo(queryClient, courseId, videoId, (video) => {
        const others = isEmpty(language)
          ? video.transcripts
          : video.transcripts.filter(transcript => transcript !== language);
        return withTranscripts([...others, newLanguage]);
      });
    },
  });
};

/** Stop ordering transcripts automatically for the course. */
export const useClearTranscriptPreferences = (courseId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deleteTranscriptPreferences(courseId),
    onSuccess: () => {
      updatePageSettings(queryClient, courseId, () => ({ activeTranscriptPreferences: { modified: new Date() } }));
    },
  });
};

export const useUpdateTranscriptCredentials = (courseId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (credentials: TranscriptCredentials) => setTranscriptCredentials(courseId, credentials),
    onSuccess: (_data, { provider }) => {
      updatePageSettings(queryClient, courseId, ({ transcriptCredentials }) => ({
        transcriptCredentials: { ...transcriptCredentials, [camelCase(provider)]: true },
      }));
    },
  });
};

export const useUpdateTranscriptPreferences = (courseId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (preferences: TranscriptPreferences) => setTranscriptPreferences(courseId, preferences),
    onSuccess: (activeTranscriptPreferences) => {
      updatePageSettings(queryClient, courseId, () => ({ activeTranscriptPreferences }));
    },
  });
};

/*
 * Video uploads. Each step is its own mutation, and `VideoUploadProvider`
 * runs them, keeping the abort controllers and the status of each upload.
 */

const isOkStatus = (status: number) => status >= 200 && status < 300;

/** Register a video with the course. Resolves to where its file must be uploaded. */
export const useCreateVideoUpload = (courseId: string) =>
  useMutation({
    mutationFn: async ({ file, signal }: { file: File; signal?: AbortSignal; }) => {
      const response = await addVideo(courseId, file, signal);
      if (!isOkStatus(response.status)) {
        throw new Error(`Server responded with status ${response.status}`);
      }
      const [{ uploadUrl, edxVideoId }] = camelCaseObject(response.data).files;
      return { uploadUrl: uploadUrl as string, edxVideoId: edxVideoId as string };
    },
  });

/** Upload the file of a video registered with `useCreateVideoUpload()`. */
export const useUploadVideoFile = () =>
  useMutation({
    mutationFn: async ({ uploadUrl, file, signal }: { uploadUrl: string; file: File; signal?: AbortSignal; }) => {
      const response = await uploadVideo(uploadUrl, file, signal);
      if (!isOkStatus(response.status)) {
        throw new Error(`Server responded with status ${response.status}`);
      }
    },
  });

/** Tell the server how the upload of a video went. */
export const useSendVideoUploadStatus = (courseId: string) =>
  useMutation({
    mutationFn: ({ edxVideoId, message, status }: { edxVideoId: string; message: string; status: string; }) =>
      sendVideoUploadStatus(courseId, edxVideoId, message, status),
  });

/** After uploading, add the videos the server now has to the top of the list. */
export const useAddUploadedVideos = (courseId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => fetchVideoList(courseId),
    onSuccess: ({ videos }) => {
      updatePageData(queryClient, courseId, (data) => {
        const knownIds = new Set(data.videos.map(video => video.id));
        const newVideos = videos.filter(video => !knownIds.has(video.edxVideoId));
        return { ...data, videos: [...updateFileValues(newVideos, true), ...data.videos] };
      });
    },
  });
};
