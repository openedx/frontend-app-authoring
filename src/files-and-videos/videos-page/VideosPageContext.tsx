import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import type { UseMutationResult } from '@tanstack/react-query';

import { RequestStatus } from '@src/data/constants';

import { useAddVideoThumbnail, useDeleteVideo, useDownloadVideos } from './data/apiHooks';
import type { SelectedVideoRow } from './data/api';
import { VideoUploadProvider } from './VideoUploadContext';

export interface EditErrors {
  delete: string[];
  thumbnail: string[];
  download: string[];
}

export interface VideosPageContextData {
  courseId: string;
  deleteVideo: (videoId: string) => Promise<void>;
  addThumbnail: (file: Blob, videoId: string) => Promise<void>;
  downloadVideos: (selectedRows: SelectedVideoRow[]) => Promise<void>;
  /** The status of the last delete, as the shared `EditFileErrors` expects it. */
  deleteStatus: string;
  /** The status of the last thumbnail upload or download, as the shared `EditFileErrors` expects it. */
  updateStatus: string;
  errors: EditErrors;
  /** Clear the error messages of one kind. Kinds this context does not keep are ignored. */
  resetErrors: (args: { errorType: string; }) => void;
}

const VideosPageContext = createContext<VideosPageContextData | undefined>(undefined);

const emptyErrors: EditErrors = { delete: [], thumbnail: [], download: [] };

const getMutationStatus = (mutation: Pick<UseMutationResult, 'isPending' | 'isError' | 'isSuccess'>) => {
  if (mutation.isPending) {
    return RequestStatus.IN_PROGRESS;
  }
  if (mutation.isError) {
    return RequestStatus.FAILED;
  }
  if (mutation.isSuccess) {
    return RequestStatus.SUCCESSFUL;
  }
  return '';
};

interface VideosPageProviderProps {
  courseId: string;
  children?: React.ReactNode;
}

/**
 * Shared state of the videos page: the edits made from the videos table (delete,
 * thumbnails, downloads) and their errors, which the page shows above the table.
 * It also provides the upload context (`useVideoUploadContext()`).
 *
 * The videos themselves are server data: use the hooks in `data/apiHooks.ts`.
 */
const VideosPageProvider = ({ courseId, children }: VideosPageProviderProps) => {
  const [errors, setErrors] = useState<EditErrors>(emptyErrors);
  // Follows the operations and not the mutations: a thumbnail and a download share one alert, and
  // a new operation of either kind has to bring a dismissed alert back.
  const [updateStatus, setUpdateStatus] = useState('');

  const deleteMutation = useDeleteVideo(courseId);
  const thumbnailMutation = useAddVideoThumbnail(courseId);
  const downloadMutation = useDownloadVideos(courseId);

  const addError = (errorType: keyof EditErrors, message: string) =>
    setErrors((current) => ({ ...current, [errorType]: [...current[errorType], message] }));

  const resetErrors = useCallback(({ errorType }: { errorType: string; }) => {
    if (errorType in emptyErrors) {
      setErrors((current) => ({ ...current, [errorType]: [] }));
    }
  }, []);

  const deleteVideo = async (videoId: string) => {
    try {
      await deleteMutation.mutateAsync(videoId);
    } catch {
      addError('delete', `Failed to delete file id ${videoId}.`);
    }
  };

  const addThumbnail = async (file: Blob, videoId: string) => {
    resetErrors({ errorType: 'thumbnail' });
    setUpdateStatus(RequestStatus.IN_PROGRESS);
    try {
      await thumbnailMutation.mutateAsync({ videoId, file });
      setUpdateStatus(RequestStatus.SUCCESSFUL);
    } catch (error) {
      const message = (error as { response?: { data?: { error?: string; }; }; }).response?.data?.error;
      addError('thumbnail', message || `Failed to add thumbnail for video id ${videoId}.`);
      setUpdateStatus(RequestStatus.FAILED);
    }
  };

  const downloadVideos = async (selectedRows: SelectedVideoRow[]) => {
    setUpdateStatus(RequestStatus.IN_PROGRESS);
    try {
      const problems = await downloadMutation.mutateAsync(selectedRows);
      problems.forEach(problem => addError('download', problem));
      // A download that resolves with problems counts as failed.
      setUpdateStatus(problems.length > 0 ? RequestStatus.FAILED : RequestStatus.SUCCESSFUL);
    } catch {
      addError('download', 'Failed to download zip file of videos.');
      setUpdateStatus(RequestStatus.FAILED);
    }
  };

  const deleteStatus = getMutationStatus(deleteMutation);

  const context = useMemo<VideosPageContextData>(() => ({
    courseId,
    deleteVideo,
    addThumbnail,
    downloadVideos,
    deleteStatus,
    updateStatus,
    errors,
    resetErrors,
  }), [courseId, deleteStatus, updateStatus, errors, resetErrors]);

  return (
    <VideosPageContext.Provider value={context}>
      <VideoUploadProvider courseId={courseId}>
        {children}
      </VideoUploadProvider>
    </VideosPageContext.Provider>
  );
};

export function useVideosPageContext(): VideosPageContextData {
  const ctx = useContext(VideosPageContext);
  if (ctx === undefined) {
    /* istanbul ignore next */
    throw new Error('useVideosPageContext() was used in a component without a <VideosPageProvider> ancestor.');
  }
  return ctx;
}

export default VideosPageProvider;
