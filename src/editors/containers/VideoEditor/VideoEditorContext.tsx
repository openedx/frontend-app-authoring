/**
 * The video editor's state, and the operations that change it through the server.
 *
 * The provider is mounted by `VideoEditor` once the
 * data it is seeded from has loaded (see `useInitialVideoState()`), so the state is never "not loaded yet", and it
 * unmounts with the editor, so nothing carries over from one editor to the next.
 */
import React from 'react';

import {
  useDeleteTranscript,
  useImportTranscript,
  useTranscriptImportCheck,
  useUpdateTranscriptLanguage,
  useUploadAsset,
  useUploadThumbnail,
  useUploadTranscript,
} from '@src/editors/data/apiHooks';
import { parseYoutubeId } from '@src/editors/data/services/cms/api';

import { type VideoState, videoReducer } from './data/videoState';

export interface VideoEditorContextData {
  /** The current state, for rendering. */
  state: VideoState;
  /**
   * The latest state, synchronously: unlike `state`, it already includes an `updateField()` made earlier in the
   * same event. Use it in callbacks that must not miss an edit.
   */
  getState: () => VideoState;
  /** Merges the given fields into the state. */
  updateField: (payload: Partial<VideoState>) => void;

  /** Uploads a thumbnail for the current video id and shows it once uploaded (unless `emptyCanvas`). */
  uploadThumbnail: (args: { thumbnail: File; emptyCanvas?: boolean; }) => void;

  /** Uploads a handout file to the course and sets it as the handout. */
  uploadHandout: (args: { file: File; }) => void;
  /** True if the last handout upload failed. */
  isHandoutUploadError: boolean;

  /** Uploads a transcript file for a language and adds the language to the transcripts. */
  uploadTranscript: (args: { language: string; file: File; }) => void;
  /** Deletes the transcript for a language and removes it from the transcripts. */
  deleteTranscript: (args: { language: string; }) => void;
  /** Moves a transcript to another language. */
  updateTranscriptLanguage: (args: { newLanguageCode: string; languageBeforeChange: string; }) => void;
  /** Deletes the transcript for a language, then uploads the new file for it. */
  replaceTranscript: (args: { newFile: File; newFilename?: string; language: string; }) => void;
  /** Imports the English transcript of the YouTube video and adds it to the transcripts. */
  importTranscript: () => void;
  /** Asks whether the YouTube video's transcript can be imported; if so, sets `allowTranscriptImport`. */
  checkTranscriptsForImport: (args: { videoId: string; youTubeId: string; }) => void;
  /** True if the last transcript upload failed. */
  isTranscriptUploadError: boolean;
  /** True if the last transcript delete failed. */
  isTranscriptDeleteError: boolean;
}

const VideoEditorContext = React.createContext<VideoEditorContextData | undefined>(undefined);

export const useVideoEditor = (): VideoEditorContextData => {
  const ctx = React.useContext(VideoEditorContext);
  if (ctx === undefined) {
    /* istanbul ignore next */
    throw new Error('This component needs to be wrapped in <VideoEditorProvider>');
  }
  return ctx;
};

/** Drops the (first) placeholder '' of a transcript row whose language was never picked. */
const withoutPlaceholder = (transcripts: string[]) => {
  const index = transcripts.indexOf('');
  return index === -1 ? transcripts : [...transcripts.slice(0, index), ...transcripts.slice(index + 1)];
};

interface ProviderProps {
  initialState: VideoState;
  /**
   * Kept up to date with the latest state, for code outside the provider: `VideoEditor` reads it to build the
   * content to save when the editor's Save button is clicked.
   */
  stateRef?: React.MutableRefObject<VideoState | null>;
  children: React.ReactNode;
}

export const VideoEditorProvider: React.FC<ProviderProps> = ({ initialState, stateRef, children }) => {
  const [state, dispatch] = React.useReducer(videoReducer, initialState);
  // The latest state, updated synchronously by `updateField()`. React applies `dispatch` on the next render, but
  // the save button reads the state right after blurring the focused field, in the same event.
  const latest = React.useRef(state);

  React.useLayoutEffect(() => {
    if (stateRef) {
      // eslint-disable-next-line no-param-reassign
      stateRef.current = latest.current;
    }
  }, [stateRef]);

  const updateField = React.useCallback((payload: Partial<VideoState>) => {
    const action = { type: 'updateField', payload } as const;
    latest.current = videoReducer(latest.current, action);
    if (stateRef) {
      // eslint-disable-next-line no-param-reassign
      stateRef.current = latest.current;
    }
    dispatch(action);
  }, [stateRef]);

  const getState = React.useCallback(() => latest.current, []);

  const uploadThumbnailMutation = useUploadThumbnail();
  const uploadAssetMutation = useUploadAsset();
  const uploadTranscriptMutation = useUploadTranscript();
  const deleteTranscriptMutation = useDeleteTranscript();
  const updateTranscriptLanguageMutation = useUpdateTranscriptLanguage();
  const importTranscriptMutation = useImportTranscript();

  // The YouTube transcript check: first for the video the editor opened with, then for each YouTube URL the user
  // enters. A positive answer sets `allowTranscriptImport`, which then stays set.
  const [importCheck, setImportCheck] = React.useState(() => ({
    videoId: initialState.videoId,
    youTubeId: parseYoutubeId(initialState.videoSource ?? ''),
  }));
  const { data: importCheckData } = useTranscriptImportCheck(importCheck.videoId, importCheck.youTubeId);
  React.useEffect(() => {
    if (importCheckData?.command === 'import') {
      updateField({ allowTranscriptImport: true });
    }
  }, [importCheckData]);

  // Each operation reads the state when it is called and updates it when its request succeeds.
  // They use `mutateAsync` rather than `mutate`'s callbacks, which only run for the latest call: two transcripts can
  // upload at once.
  const uploadTranscript = ({ language, file }: { language: string; file: File; }) => {
    const { transcripts, videoId } = latest.current;
    const transcriptsPlaceholderRemoved = withoutPlaceholder(transcripts);
    uploadTranscriptMutation.mutateAsync({ transcript: file, videoId, language }).then((data) => {
      // If we aren't replacing, add the language to the transcripts.
      if (!transcriptsPlaceholderRemoved.includes(language)) {
        updateField({ transcripts: [...transcriptsPlaceholderRemoved, language] });
      }
      if (videoId === '') {
        updateField({ videoId: data.edx_video_id });
      }
    }).catch(() => {/* shown through isTranscriptUploadError */});
  };

  const ctx: VideoEditorContextData = {
    state,
    getState,
    updateField,

    uploadThumbnail: ({ thumbnail, emptyCanvas }) => {
      const { videoId } = latest.current;
      uploadThumbnailMutation.mutateAsync({ thumbnail, videoId }).then((thumbnailUrl) => {
        if (!emptyCanvas) {
          updateField({ thumbnail: thumbnailUrl });
        }
      }).catch((e) => {
        // eslint-disable-next-line no-console
        console.log({ UploadFailure: e }, 'Resampling thumbnail upload');
      });
    },

    uploadHandout: ({ file }) => {
      uploadAssetMutation.mutateAsync(file).then((asset) => {
        // Store the course-agnostic /static/ path so the handout keeps working after a course rerun.
        updateField({ handout: asset.portableUrl, handoutUrl: asset.url });
      }).catch(() => {/* shown through isHandoutUploadError */});
    },
    isHandoutUploadError: uploadAssetMutation.isError,

    uploadTranscript,

    deleteTranscript: ({ language }) => {
      const { transcripts, videoId } = latest.current;
      deleteTranscriptMutation.mutateAsync({ language, videoId }).then(() => {
        updateField({ transcripts: transcripts.filter((langCode) => langCode !== language) });
      }).catch(() => {/* shown through isTranscriptDeleteError */});
    },

    updateTranscriptLanguage: ({ newLanguageCode, languageBeforeChange }) => {
      const { transcripts, videoId } = latest.current;
      updateTranscriptLanguageMutation.mutateAsync({ videoId, languageBeforeChange, newLanguageCode }).then(() => {
        const newTranscripts = transcripts.filter((transcript) => transcript !== languageBeforeChange);
        newTranscripts.push(newLanguageCode);
        updateField({ transcripts: newTranscripts });
      }).catch(() => {/* a failure shows nothing */});
    },

    replaceTranscript: ({ newFile, language }) => {
      const { videoId } = latest.current;
      deleteTranscriptMutation.mutateAsync({ language, videoId }).then(() => {
        uploadTranscript({ language, file: newFile });
      }).catch(() => {/* shown through isTranscriptDeleteError */});
    },

    importTranscript: () => {
      const { transcripts, videoSource, videoId } = latest.current;
      const transcriptsPlaceholderRemoved = withoutPlaceholder(transcripts);
      importTranscriptMutation.mutateAsync({ youTubeId: parseYoutubeId(videoSource) as string }).then((data) => {
        updateField({ transcripts: [...transcriptsPlaceholderRemoved, 'en'] });
        if (videoId === '') {
          updateField({ videoId: data.edx_video_id });
        }
      }).catch(() => {/* a failure shows nothing */});
    },

    checkTranscriptsForImport: ({ videoId, youTubeId }) => setImportCheck({ videoId, youTubeId }),

    isTranscriptUploadError: uploadTranscriptMutation.isError,
    isTranscriptDeleteError: deleteTranscriptMutation.isError,
  };

  return <VideoEditorContext.Provider value={ctx}>{children}</VideoEditorContext.Provider>;
};
