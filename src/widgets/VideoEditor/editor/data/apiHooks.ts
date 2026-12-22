/**
 * The video editor's own mutations: thumbnail uploads and transcript changes. Like the editors' shared data hooks,
 * each reads the block id and learning context from `EditorContext`, so it has to be used under
 * `<EditorContextProvider>`.
 */
import type { AxiosError } from 'axios';
import { getSiteConfig } from '@openedx/frontend-base';
import { useMutation } from '@tanstack/react-query';

import { useEditorContext } from '@src/editors/EditorContext';
import api from '@src/editors/data/services/cms/api';
import { resolveHandlerUrl } from '@src/editors/data/services/cms/handlerUrl';

/** Uploads a video thumbnail (`uploadThumbnail`). Resolves to the thumbnail's absolute URL. */
export const useUploadThumbnail = () => {
  const { learningContextId } = useEditorContext();
  return useMutation<string, AxiosError, { thumbnail: File; videoId: string; }>({
    mutationFn: async ({ thumbnail, videoId }) => {
      const { data } = await api.uploadThumbnail({
        learningContextId,
        thumbnail,
        videoId,
      });
      // In local environments image_url is a relative path; in stage and production it is absolute.
      return data.image_url.startsWith('/') ? getSiteConfig().cmsBaseUrl + data.image_url : data.image_url;
    },
  });
};

/** Library blocks send transcript requests to a handler URL the server issues; resolve a fresh one each time. */
const libraryTranscriptHandlerUrl = (blockId: string) =>
  resolveHandlerUrl({
    blockId,
    handlerName: 'studio_transcript',
    isLibrary: true,
  });

/**
 * Uploads a transcript file for one language (`uploadTranscript`). Resolves to the response body, whose
 * `edx_video_id` the video editor adopts if it had no video id yet.
 */
export const useUploadTranscript = () => {
  const { blockId, isLibrary } = useEditorContext();
  return useMutation<any, AxiosError, { transcript: File; videoId: string; language: string; }>({
    mutationFn: async ({ transcript, videoId, language }) => {
      if (isLibrary) {
        const handlerUrl = await libraryTranscriptHandlerUrl(blockId);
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
      })).data;
    },
  });
};

/** Deletes the transcript for one language (`deleteTranscript`). */
export const useDeleteTranscript = () => {
  const { blockId, isLibrary } = useEditorContext();
  return useMutation<unknown, AxiosError, { videoId: string; language: string; }>({
    mutationFn: async ({ videoId, language }) => {
      if (isLibrary) {
        const handlerUrl = await libraryTranscriptHandlerUrl(blockId);
        return (await api.deleteTranscriptV2({ handlerUrl, videoId, language })).data;
      }
      return (await api.deleteTranscript({
        blockId,
        videoId,
        language,
      })).data;
    },
  });
};

/**
 * Moves a transcript to another language (`getTranscriptFile` then `updateTranscriptLanguage`): downloads the
 * file and uploads it again under the new language code.
 */
export const useUpdateTranscriptLanguage = () => {
  const { blockId, isLibrary } = useEditorContext();
  return useMutation<unknown, AxiosError, { videoId: string; languageBeforeChange: string; newLanguageCode: string; }>({
    mutationFn: async ({ videoId, languageBeforeChange, newLanguageCode }) => {
      const handlerUrl = isLibrary ? await libraryTranscriptHandlerUrl(blockId) : '';
      const { data: transcriptText } = isLibrary
        ? await api.getTranscriptV2({ handlerUrl, videoId, language: languageBeforeChange })
        : await api.getTranscript({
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
      })).data;
    },
  });
};

/**
 * Imports the YouTube video's English transcript (`importTranscript`). Resolves to the response body, whose
 * `edx_video_id` the video editor adopts if it had no video id yet.
 */
export const useImportTranscript = () => {
  const { blockId } = useEditorContext();
  // This does not invalidate `useTranscriptImportCheck()`: the video editor seeds `allowTranscriptImport` from that
  // query once, and leaves it as it is after an import.
  return useMutation<any, AxiosError, { youTubeId: string; }>({
    mutationFn: async ({ youTubeId }) => (await api.importTranscript({ blockId, youTubeId })).data,
  });
};
