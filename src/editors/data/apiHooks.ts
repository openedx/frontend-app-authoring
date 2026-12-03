/**
 * React Query data layer for the block editors: every query and mutation for server data the editors read or
 * change. The plain API calls live in `services/cms/api.ts`.
 *
 * Every hook reads the block id, block type, learning context and endpoints from `EditorContext`, so it has to be
 * used under `<EditorContextProvider>`. Request status comes from each hook's own result (`isLoading`, `isError`,
 * `error`, a mutation's `isPending` and `reset()`).
 *
 * Caching
 * =======
 *
 * Every query is keyed by learning context (and block, where it depends on one), and uses `gcTime: 0`: its cache
 * entry is dropped as soon as the last component using it unmounts. So opening an editor always fetches fresh data,
 * and nothing leaks from one editor into the next. No query is retried after a failure (`retry: false`), so an error
 * shows at once, as it did before React Query.
 *
 * The queries an editor's form is seeded from, or that decide whether it shows (the block, its ancestors and studio
 * view, the course details and the advanced settings), load once: they are not fetched again while the editor stays
 * open, whether they succeeded or failed. Only an explicit invalidation fetches them again, and the only one,
 * after a save, does not refetch the queries in use. Forms still keep their own copy of what they were seeded with
 * and do not start over if a query changes.
 *
 * The other queries (images, videos, video features, handler URLs, the transcript import check) use the global
 * one-hour `staleTime`, and are fetched again on window focus once stale or failed. The mutations that change them
 * invalidate them: an image upload refetches the images, a video upload the videos.
 *
 * Course-only endpoints (course details, videos, advanced settings) resolve to an empty value without a request
 * when the learning context is a library.
 */
import type { AxiosError } from 'axios';
import { v4 as uuid4 } from 'uuid';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';

import { useEditorContext } from '@src/editors/EditorContext';
import { camelizeKeys, getLibraryImageAssets, parseLibraryImageData } from '@src/editors/utils';
import { isLibraryKey } from '@src/generic/key-utils';
import { createLibraryBlock, type LibraryBlockMetadata } from '@src/library-authoring/data/api';
import { acceptedImgKeys } from '@src/editors/sharedComponents/ImageUploadModal/SelectImageModal/utils';
import { blockTypes } from './constants/app';
import { problemTitles } from './constants/problem';
import api, {
  loadImages,
  type AncestorsResponse,
  type FieldsResponse,
} from './services/cms/api';
import { resolveHandlerUrl } from './services/cms/handlerUrl';
import * as urls from './services/cms/urls';

// ---------------------------------------------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------------------------------------------

/** The block's fields, as returned by the server (snake_case). */
export type EditorBlock = FieldsResponse;

/** The ancestors of a course block (snake_case). */
export type BlockAncestors = AncestorsResponse;

/** The block's studio view. Course blocks return `html`, library blocks return `content`. */
export interface StudioView {
  html?: string;
  content?: string;
  [otherKey: string]: any;
}

/** Course settings details (snake_case). `license` is what the video editor reads. */
export interface CourseDetails {
  license?: string | null;
  [otherKey: string]: any;
}

/** An image in the course or library, camel-cased. */
export interface EditorImage {
  id: string;
  displayName: string;
  url: string;
  externalUrl: string;
  portableUrl: string;
  thumbnail: string;
  locked: boolean;
  contentType?: string;
  /** Milliseconds since the epoch */
  dateAdded?: number;
  staticFullUrl?: string;
  fileSize?: number;
  usageLocations?: { displayLocation: string; url: string; }[];
  [otherKey: string]: any;
}

export interface EditorImages {
  /** Keyed by image id (course) or file name (library) */
  images: Record<string, EditorImage>;
  /** The total number of images on the server, not just the pages loaded so far */
  imageCount: number;
}

/** A video in the course's video uploads list (snake_case). */
export interface CourseVideo {
  edx_video_id: string;
  client_video_id: string;
  course_video_image_url: string;
  created: string;
  duration: number;
  status: string;
  status_nontranslated: string;
  transcripts: string[];
  transcript_urls?: Record<string, string>;
  [otherKey: string]: any;
}

/** The course's advanced settings, keyed by setting name. */
export type AdvancedSettings = Record<string, { value: any; [otherKey: string]: any; }>;

export interface VideoFeatures {
  allowThumbnailUpload: boolean;
  videoSharingEnabled: boolean;
}

/** `command` is "import" when a YouTube transcript can be imported. */
export interface TranscriptImportCheck {
  command: string;
  status?: string;
  [otherKey: string]: any;
}

export interface VideoUploadRequest {
  files: { file_name: string; content_type: string; }[];
}

export interface VideoUploadResponse {
  files: { file_name: string; edx_video_id: string; upload_url: string; }[];
}

// ---------------------------------------------------------------------------------------------------------------
// Query keys
// ---------------------------------------------------------------------------------------------------------------

export const editorQueryKeys = {
  all: ['editors'] as const,
  learningContext: (learningContextId: string) => [...editorQueryKeys.all, learningContextId] as const,
  /** Everything that depends on one block. Invalidate this after saving the block. */
  block: (learningContextId: string, blockId: string | null) => (
    [...editorQueryKeys.learningContext(learningContextId), 'block', blockId ?? ''] as const
  ),
  blockFields: (learningContextId: string, blockId: string | null) => (
    [...editorQueryKeys.block(learningContextId, blockId), 'fields'] as const
  ),
  ancestors: (learningContextId: string, blockId: string | null) => (
    [...editorQueryKeys.block(learningContextId, blockId), 'ancestors'] as const
  ),
  studioView: (learningContextId: string, blockId: string | null) => (
    [...editorQueryKeys.block(learningContextId, blockId), 'studioView'] as const
  ),
  images: (learningContextId: string, blockId: string | null) => (
    [...editorQueryKeys.block(learningContextId, blockId), 'images'] as const
  ),
  handlerUrl: (learningContextId: string, blockId: string | null, handlerName: string) => (
    [...editorQueryKeys.block(learningContextId, blockId), 'handlerUrl', handlerName] as const
  ),
  transcriptImportCheck: (learningContextId: string, blockId: string | null, videoId: string, youTubeId: string) => (
    [...editorQueryKeys.block(learningContextId, blockId), 'transcriptImportCheck', videoId, youTubeId] as const
  ),
  courseDetails: (learningContextId: string) => (
    [...editorQueryKeys.learningContext(learningContextId), 'courseDetails'] as const
  ),
  advancedSettings: (learningContextId: string) => (
    [...editorQueryKeys.learningContext(learningContextId), 'advancedSettings'] as const
  ),
  videos: (learningContextId: string) => [...editorQueryKeys.learningContext(learningContextId), 'videos'] as const,
  videoFeatures: () => [...editorQueryKeys.all, 'videoFeatures'] as const,
};

/**
 * Options every editor query uses. See "Caching" above.
 *
 * `gcTime: 0` drops the cache entry once no editor uses it, so the next editor fetches fresh data. `retry: false`
 * shows a failure at once instead of after several tries.
 */
const editorQueryOptions = {
  gcTime: 0,
  retry: false,
} as const;

/**
 * Options for the queries an editor's form is seeded from, or that decide whether the form shows at all: they are
 * fetched once when the editor opens, and not again while it stays open (not on window focus, not on reconnect, not
 * when another component starts using them, and not even after a failure). See "Caching" above.
 */
const loadOnceQueryOptions = {
  ...editorQueryOptions,
  staleTime: Infinity,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
  retryOnMount: false,
} as const;

// ---------------------------------------------------------------------------------------------------------------
// Block queries
// ---------------------------------------------------------------------------------------------------------------

/** The block being edited (`fetchBlock`). Disabled when creating a new block. */
export const useEditorBlock = () => {
  const { learningContextId, blockId, studioEndpointUrl } = useEditorContext();
  return useQuery<EditorBlock, AxiosError>({
    queryKey: editorQueryKeys.blockFields(learningContextId, blockId),
    queryFn: async () => (await api.fetchBlockById({ blockId, studioEndpointUrl })).data,
    enabled: !!blockId,
    ...loadOnceQueryOptions,
  });
};

/** The ancestors of a course block (`fetchUnit`). Disabled for library blocks, which have none. */
export const useBlockAncestors = () => {
  const { learningContextId, blockId, studioEndpointUrl } = useEditorContext();
  return useQuery<BlockAncestors, AxiosError>({
    queryKey: editorQueryKeys.ancestors(learningContextId, blockId),
    queryFn: async () => (await api.fetchByUnitId({ blockId, studioEndpointUrl })).data,
    enabled: !!blockId?.startsWith('block-v1:'),
    ...loadOnceQueryOptions,
  });
};

/** The block's studio view (`fetchStudioView`), which the video editor parses for its license and transcripts. */
export const useStudioView = () => {
  const { learningContextId, blockId, studioEndpointUrl } = useEditorContext();
  return useQuery<StudioView, AxiosError>({
    queryKey: editorQueryKeys.studioView(learningContextId, blockId),
    queryFn: async () => (await api.fetchStudioView({ blockId, studioEndpointUrl })).data,
    enabled: !!blockId,
    ...loadOnceQueryOptions,
  });
};

/**
 * True once the data every editor needs has loaded. That is nothing when
 * creating a block, the block for a library block, and the block plus its ancestors for a course block.
 *
 * It checks for the data rather than for a successful status: once loaded, the data stays even if a later fetch
 * fails, and the form it decides on must not go away then.
 */
export const useIsEditorInitialized = (): boolean => {
  const { isLibrary, shouldCreateBlock } = useEditorContext();
  const block = useEditorBlock();
  const ancestors = useBlockAncestors();
  if (shouldCreateBlock) {
    return true;
  }
  if (isLibrary) {
    return block.data !== undefined;
  }
  return block.data !== undefined && ancestors.data !== undefined;
};

/** Where to go when the editor closes, if there is no `returnFunction`. */
export const useReturnUrl = (): string => {
  const { learningContextId, blockId, studioEndpointUrl } = useEditorContext();
  const { data } = useBlockAncestors();
  return urls.returnUrl({
    studioEndpointUrl,
    learningContextId,
    blockId,
    unitUrl: data ? { data } : null,
  });
};

/**
 * The block title to show and to save. It is what the user changed it to in this
 * editor (`setEditedTitle` in the editor context), or else the saved title, or null when there is neither yet.
 */
export const useBlockTitle = (): string | null => {
  const { editedTitle } = useEditorContext();
  const { data } = useEditorBlock();
  return editedTitle ?? data?.display_name ?? null;
};

/**
 * The URL of one of the block's XBlock handlers (`resolveHandlerUrl`). For library blocks the server issues it, for
 * course blocks it is built locally. The video editor uses `useHandlerUrl('studio_transcript')` for the transcript
 * download links of library blocks (`downloadVideoTranscriptURLV2({ transcriptHandlerUrl: data, language })`).
 */
export const useHandlerUrl = (handlerName: string) => {
  const {
    learningContextId,
    blockId,
    studioEndpointUrl,
    isLibrary,
  } = useEditorContext();
  return useQuery<string, AxiosError>({
    queryKey: editorQueryKeys.handlerUrl(learningContextId, blockId, handlerName),
    queryFn: () =>
      resolveHandlerUrl({
        studioEndpointUrl,
        blockId: blockId!,
        handlerName,
        isLibrary,
      }),
    enabled: !!blockId,
    ...editorQueryOptions,
  });
};

// ---------------------------------------------------------------------------------------------------------------
// Learning context queries
// ---------------------------------------------------------------------------------------------------------------

/** The course's settings details (`fetchCourseDetails`). An empty object for libraries. */
export const useCourseDetails = () => {
  const { learningContextId, studioEndpointUrl, isLibrary } = useEditorContext();
  return useQuery<CourseDetails, AxiosError>({
    queryKey: editorQueryKeys.courseDetails(learningContextId),
    queryFn: async () => {
      if (isLibrary) {
        return {};
      }
      return (await api.fetchCourseDetails({ studioEndpointUrl, learningContextId })).data;
    },
    ...loadOnceQueryOptions,
  });
};

/** The course's video uploads (`fetchVideos`). An empty list for libraries. */
export const useVideos = () => {
  const { learningContextId, studioEndpointUrl, isLibrary } = useEditorContext();
  return useQuery<CourseVideo[], AxiosError>({
    queryKey: editorQueryKeys.videos(learningContextId),
    queryFn: async () => {
      if (isLibrary) {
        return [];
      }
      return (await api.fetchVideos({ studioEndpointUrl, learningContextId })).data.videos;
    },
    ...editorQueryOptions,
  });
};

/** The course's advanced settings (`fetchAdvancedSettings`). An empty object for libraries. */
export const useAdvancedSettings = <T = AdvancedSettings>(select?: (data: AdvancedSettings) => T) => {
  const { learningContextId, studioEndpointUrl, isLibrary } = useEditorContext();
  return useQuery<AdvancedSettings, AxiosError, T>({
    queryKey: editorQueryKeys.advancedSettings(learningContextId),
    queryFn: async () => {
      if (isLibrary) {
        return {};
      }
      return (await api.fetchAdvancedSettings({ studioEndpointUrl, learningContextId })).data;
    },
    select,
    ...loadOnceQueryOptions,
  });
};

const problemDefaultSettingKeys = ['max_attempts', 'showanswer', 'show_reset_button', 'rerandomize'];

/** Picks the problem defaults out of the advanced settings, keeping only each setting's `value`. */
export const selectProblemDefaultSettings = (settings: AdvancedSettings): Record<string, any> => (
  Object.fromEntries(
    Object.entries(settings)
      .filter(([key]) => problemDefaultSettingKeys.includes(key))
      .map(([key, setting]) => [key, setting.value]),
  )
);

/**
 * The course defaults for new problems (`max_attempts`, `showanswer`, `show_reset_button`, `rerandomize`), in
 * snake_case as `loadProblem` expects them. `{}` for libraries. If the request fails, callers use `{}` too.
 */
export const useProblemDefaultSettings = () => useAdvancedSettings(selectProblemDefaultSettings);

/** Instance-wide video features (`fetchVideoFeatures`). */
export const useVideoFeatures = () => {
  const { studioEndpointUrl } = useEditorContext();
  return useQuery<VideoFeatures, AxiosError>({
    queryKey: editorQueryKeys.videoFeatures(),
    queryFn: async () => (await api.fetchVideoFeatures({ studioEndpointUrl })).data,
    ...editorQueryOptions,
  });
};

// ---------------------------------------------------------------------------------------------------------------
// Images
// ---------------------------------------------------------------------------------------------------------------

const fetchImagesPage = async ({
  pageNumber,
  blockId,
  learningContextId,
  studioEndpointUrl,
}: {
  pageNumber: number;
  blockId: string | null;
  learningContextId: string;
  studioEndpointUrl: string;
}): Promise<EditorImages> => {
  if (isLibraryKey(learningContextId)) {
    const { data } = await api.fetchLibraryImages({ blockId });
    const images = getLibraryImageAssets(data.files, Object.keys(acceptedImgKeys));
    return { images, imageCount: Object.keys(images).length };
  }
  const { data } = await api.fetchCourseImages({
    pageNumber,
    studioEndpointUrl,
    learningContextId,
  });
  return { images: loadImages(data.assets), imageCount: data.totalCount };
};

/** Merges the loaded pages into one record. The image count comes from the last page. */
const selectEditorImages = (data: InfiniteData<EditorImages, number>): EditorImages => ({
  images: Object.assign({}, ...data.pages.map((page) => page.images)),
  imageCount: data.pages[data.pages.length - 1]?.imageCount ?? 0,
});

/**
 * The course's (or library block's) images (`fetchImages`), paged. `data` is `{ images, imageCount }` with all the
 * pages loaded so far merged; call `fetchNextPage()` to load the next page, and check `hasNextPage` first.
 *
 * Images the user picked while creating a new block (not yet uploaded) are editor state, not part of this query.
 */
export const useEditorImages = () => {
  const { learningContextId, blockId, studioEndpointUrl } = useEditorContext();
  return useInfiniteQuery<EditorImages, AxiosError, EditorImages, ReturnType<typeof editorQueryKeys.images>, number>({
    queryKey: editorQueryKeys.images(learningContextId, blockId),
    queryFn: ({ pageParam }) =>
      fetchImagesPage({
        pageNumber: pageParam,
        blockId,
        learningContextId,
        studioEndpointUrl,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages, lastPageParam) => {
      const loaded = allPages.reduce((count, page) => count + Object.keys(page.images).length, 0);
      if (Object.keys(lastPage.images).length === 0 || loaded >= lastPage.imageCount) {
        return undefined;
      }
      return lastPageParam + 1;
    },
    select: selectEditorImages,
    enabled: !!blockId,
    ...editorQueryOptions,
  });
};

// ---------------------------------------------------------------------------------------------------------------
// Block mutations
// ---------------------------------------------------------------------------------------------------------------

/** Tell an open course outline (in another tab) to refresh after a save. */
const notifyCourseOfSave = (requestBody: unknown) => {
  let parsedData: Record<string, any> = {};
  try {
    parsedData = typeof requestBody === 'string' ? JSON.parse(requestBody) : (requestBody as Record<string, any>) ?? {};
  } catch {
    /* istanbul ignore next */
    parsedData = {};
  }
  if (parsedData?.has_changes || !('has_changes' in parsedData)) {
    const storageKey = 'courseRefreshTriggerOnComponentEditSave';
    const now = Date.now().toString();
    sessionStorage.setItem(storageKey, now);
    window.dispatchEvent(new StorageEvent('storage', { key: storageKey, newValue: now }));
  }
};

export interface SaveBlockVariables {
  /**
   * What the editor's `getContent()` returns: the html string for text blocks, `{ olx, settings }` for problems,
   * the video settings for videos, the settings object for pdfs. See `normalizeContent` in `services/cms/api.ts`.
   */
  content: any;
  /** The block's title as the user left it. */
  title: string | null;
  /** Only when saving a block that `useCreateBlock()` just created: its new id. Defaults to the context's. */
  blockId?: string;
}

/**
 * Saves the block (`saveBlock`). Resolves to the server's response body, which is what `returnFunction()` gets.
 * Validation (`validateEntry`) and closing the editor stay with the caller.
 */
export const useSaveBlock = () => {
  const {
    learningContextId,
    blockId: contextBlockId,
    blockType,
    studioEndpointUrl,
  } = useEditorContext();
  const queryClient = useQueryClient();
  return useMutation<any, AxiosError, SaveBlockVariables>({
    mutationFn: async ({ content, title, blockId = contextBlockId ?? '' }) => {
      const response = await api.saveBlock({
        blockId,
        blockType,
        content,
        learningContextId,
        studioEndpointUrl,
        title,
      });
      notifyCourseOfSave(response.config?.data);
      return response.data;
    },
    // The editor normally closes right after saving. Mark its data stale without refetching it under the closing
    // editor; it is refetched the next time the block is opened.
    onSuccess: (_data, { blockId = contextBlockId }) =>
      queryClient.invalidateQueries({
        queryKey: editorQueryKeys.block(learningContextId, blockId ?? null),
        refetchType: 'none',
      }),
  });
};

/**
 * The definition id for a new library block: a slug of the title plus a short random suffix, or a UUID when the
 * title is empty or still one of the default problem titles.
 */
export const makeDefinitionId = (title: string | null, blockType: string): string => {
  // Remove any special character, a slug should be created with unicode letters, numbers, underscores or hyphens.
  const cleanTitle = title?.toLowerCase().replace(/[^a-zA-Z0-9_\s-]/g, '').trim();
  if (!cleanTitle || (blockType === blockTypes.problem && problemTitles.has(title ?? ''))) {
    return `${uuid4()}`;
  }
  // add a short random suffix to prevent conflicting IDs.
  const suffix = uuid4().split('-')[4];
  return `${cleanTitle.replaceAll(/\s+/g, '-')}-${suffix}`;
};

/**
 * Creates a new, empty library block of the context's type (`createBlock`). Resolves to the new block's metadata;
 * its `id` is the block id to pass to `useBatchUploadAssets()` and `useSaveBlock()` next.
 */
export const useCreateBlock = () => {
  const { learningContextId, blockType } = useEditorContext();
  return useMutation<LibraryBlockMetadata, AxiosError, { title: string | null; }>({
    mutationFn: ({ title }) =>
      createLibraryBlock({
        libraryId: learningContextId,
        blockType,
        definitionId: makeDefinitionId(title, blockType),
      }),
  });
};

/** An uploaded asset, camel-cased. Course assets have more fields than library ones. */
export type UploadedAsset = EditorImage;

const uploadAssetRequest = async ({
  file,
  blockId,
  learningContextId,
  studioEndpointUrl,
}: {
  file: File;
  blockId: string | null;
  learningContextId: string;
  studioEndpointUrl: string;
}): Promise<UploadedAsset> => {
  const response = await api.uploadAsset({
    learningContextId,
    asset: file,
    studioEndpointUrl,
    blockId,
  });
  const asset = isLibraryKey(learningContextId) ? parseLibraryImageData(response.data) : response.data.asset;
  return camelizeKeys(asset) as UploadedAsset;
};

/**
 * Uploads a file to the course's files, or to the library block's static assets (`uploadAsset`). Resolves to the
 * camel-cased asset: what `setSelection()` got in the image modal, and whose `url` the video handout uses.
 *
 * Not for new blocks: while creating a block, keep the picked files in editor state and pass them to
 * `useBatchUploadAssets()` once the block exists.
 */
export const useUploadAsset = () => {
  const { learningContextId, blockId, studioEndpointUrl } = useEditorContext();
  const queryClient = useQueryClient();
  return useMutation<UploadedAsset, AxiosError, File>({
    mutationFn: (file) =>
      uploadAssetRequest({
        file,
        blockId,
        learningContextId,
        studioEndpointUrl,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: editorQueryKeys.images(learningContextId, blockId) }),
  });
};

/** Replace the temporary (data URL) copy of an image in the content with the uploaded asset's path. */
const replaceTemporaryImageLink = (asset: UploadedAsset, file: File, content: any): Promise<any> => (
  new Promise((resolve, reject) => {
    const imagePath = `/${asset.portableUrl}`;
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      const imageBS64 = reader.result as string;
      resolve(
        typeof content === 'string'
          ? content.replace(imageBS64, imagePath)
          : { ...content, olx: content.olx.replace(imageBS64, imagePath) },
      );
    });
    reader.addEventListener('error', () => reject(reader.error));
    reader.readAsDataURL(file);
  })
);

/**
 * Uploads the images picked while creating a block to the new block, one after the other, and resolves to the
 * content with each temporary image link replaced by its uploaded path (`batchUploadAssets`).
 */
export const useBatchUploadAssets = () => {
  const { learningContextId, studioEndpointUrl } = useEditorContext();
  return useMutation<any, AxiosError, { blockId: string; files: File[]; content: any; }>({
    mutationFn: async ({ blockId, files, content }) => {
      let parsedContent = content;
      for (const file of files) {
        // eslint-disable-next-line no-await-in-loop
        const asset = await uploadAssetRequest({
          file,
          blockId,
          learningContextId,
          studioEndpointUrl,
        });
        // eslint-disable-next-line no-await-in-loop
        parsedContent = await replaceTemporaryImageLink(asset, file, parsedContent);
      }
      return parsedContent;
    },
  });
};

// ---------------------------------------------------------------------------------------------------------------
// Video
// ---------------------------------------------------------------------------------------------------------------

/** Uploads a video thumbnail (`uploadThumbnail`). Resolves to the thumbnail's absolute URL. */
export const useUploadThumbnail = () => {
  const { learningContextId, studioEndpointUrl } = useEditorContext();
  return useMutation<string, AxiosError, { thumbnail: File; videoId: string; }>({
    mutationFn: async ({ thumbnail, videoId }) => {
      const { data } = await api.uploadThumbnail({
        studioEndpointUrl,
        learningContextId,
        thumbnail,
        videoId,
      });
      // In local environments image_url is a relative path; in stage and production it is absolute.
      return data.image_url.startsWith('/') ? studioEndpointUrl + data.image_url : data.image_url;
    },
  });
};

/** Library blocks send transcript requests to a handler URL the server issues; resolve a fresh one each time. */
const libraryTranscriptHandlerUrl = (studioEndpointUrl: string, blockId: string) =>
  resolveHandlerUrl({
    studioEndpointUrl,
    blockId,
    handlerName: 'studio_transcript',
    isLibrary: true,
  });

/**
 * Uploads a transcript file for one language (`uploadTranscript`). Resolves to the response body, whose
 * `edx_video_id` the video editor adopts if it had no video id yet.
 */
export const useUploadTranscript = () => {
  const { blockId, studioEndpointUrl, isLibrary } = useEditorContext();
  return useMutation<any, AxiosError, { transcript: File; videoId: string; language: string; }>({
    mutationFn: async ({ transcript, videoId, language }) => {
      if (isLibrary) {
        const handlerUrl = await libraryTranscriptHandlerUrl(studioEndpointUrl, blockId!);
        return (await api.uploadTranscriptV2({
          handlerUrl,
          transcript,
          videoId,
          language,
        })).data;
      }
      return (await api.uploadTranscript({
        blockId,
        transcript,
        videoId,
        language,
        studioEndpointUrl,
      })).data;
    },
  });
};

/** Deletes the transcript for one language (`deleteTranscript`). */
export const useDeleteTranscript = () => {
  const { blockId, studioEndpointUrl, isLibrary } = useEditorContext();
  return useMutation<unknown, AxiosError, { videoId: string; language: string; }>({
    mutationFn: async ({ videoId, language }) => {
      if (isLibrary) {
        const handlerUrl = await libraryTranscriptHandlerUrl(studioEndpointUrl, blockId!);
        return (await api.deleteTranscriptV2({ handlerUrl, videoId, language })).data;
      }
      return (await api.deleteTranscript({
        blockId,
        videoId,
        language,
        studioEndpointUrl,
      })).data;
    },
  });
};

/**
 * Moves a transcript to another language (`getTranscriptFile` then `updateTranscriptLanguage`): downloads the
 * file and uploads it again under the new language code.
 */
export const useUpdateTranscriptLanguage = () => {
  const { blockId, studioEndpointUrl, isLibrary } = useEditorContext();
  return useMutation<unknown, AxiosError, { videoId: string; languageBeforeChange: string; newLanguageCode: string; }>({
    mutationFn: async ({ videoId, languageBeforeChange, newLanguageCode }) => {
      const handlerUrl = isLibrary ? await libraryTranscriptHandlerUrl(studioEndpointUrl, blockId!) : '';
      const { data: transcriptText } = isLibrary
        ? await api.getTranscriptV2({ handlerUrl, videoId, language: languageBeforeChange })
        : await api.getTranscript({
          studioEndpointUrl,
          blockId,
          videoId,
          language: languageBeforeChange,
        });
      const file = new File(
        [new Blob([transcriptText], { type: 'text/plain' })],
        `${videoId}_${newLanguageCode}.srt`,
        { type: 'text/plain' },
      );
      if (isLibrary) {
        return (await api.uploadTranscriptV2({
          handlerUrl,
          transcript: file,
          videoId,
          language: languageBeforeChange,
          newLanguage: newLanguageCode,
        })).data;
      }
      return (await api.uploadTranscript({
        blockId,
        transcript: file,
        videoId,
        language: languageBeforeChange,
        newLanguage: newLanguageCode,
        studioEndpointUrl,
      })).data;
    },
  });
};

/**
 * Whether the YouTube video's transcript can be imported (`checkTranscriptsForImport`): `data.command === 'import'`.
 * Disabled until there is a YouTube id.
 */
export const useTranscriptImportCheck = (videoId: string, youTubeId: string | null | undefined) => {
  const { learningContextId, blockId, studioEndpointUrl } = useEditorContext();
  return useQuery<TranscriptImportCheck, AxiosError>({
    queryKey: editorQueryKeys.transcriptImportCheck(learningContextId, blockId, videoId, youTubeId ?? ''),
    queryFn: async () =>
      (await api.checkTranscriptsForImport({
        blockId,
        videoId,
        youTubeId,
        studioEndpointUrl,
      })).data,
    enabled: !!youTubeId && !!blockId,
    ...editorQueryOptions,
  });
};

/**
 * Imports the YouTube video's English transcript (`importTranscript`). Resolves to the response body, whose
 * `edx_video_id` the video editor adopts if it had no video id yet.
 */
export const useImportTranscript = () => {
  const { blockId, studioEndpointUrl } = useEditorContext();
  // This does not invalidate `useTranscriptImportCheck()`: the video editor seeds `allowTranscriptImport` from that
  // query once, and leaves it as it is after an import.
  return useMutation<any, AxiosError, { youTubeId: string; }>({
    mutationFn: async ({ youTubeId }) => (await api.importTranscript({ blockId, studioEndpointUrl, youTubeId })).data,
  });
};

/**
 * Registers new video uploads with the course (`uploadVideo`). Resolves to the server's `files`, each with the
 * `upload_url` the caller then PUTs the file to. That upload, its progress and cancelling stay with the caller.
 */
export const useUploadVideo = () => {
  const { learningContextId, studioEndpointUrl } = useEditorContext();
  const queryClient = useQueryClient();
  return useMutation<VideoUploadResponse, AxiosError, VideoUploadRequest>({
    mutationFn: async (data) => (await api.uploadVideo({ data, studioEndpointUrl, learningContextId })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: editorQueryKeys.videos(learningContextId) }),
  });
};
