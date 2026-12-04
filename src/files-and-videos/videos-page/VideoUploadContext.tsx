import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';

import { RequestStatus } from '@src/data/constants';

import {
  useAddUploadedVideos,
  useCreateVideoUpload,
  useSendVideoUploadStatus,
  useUploadVideoFile,
} from './data/apiHooks';

export interface UploadEntry {
  name: string;
  status: string;
}

/** Keyed by `video_<index>` until the server assigns the video an id, then by that id. */
export type UploadData = Record<string, UploadEntry>;

export interface VideoUploadContextData {
  uploadData: UploadData;
  uploadCount: number;
  /** The status of the current (or last) batch of uploads, as a `RequestStatus`. */
  addStatus: string;
  addErrors: string[];
  uploadVideos: (files: File[]) => Promise<void>;
  cancelUploads: () => void;
  /** Tell the server that the uploads still on the list failed: the page is being closed. */
  markUploadsFailed: () => void;
  resetAddErrors: () => void;
}

const VideoUploadContext = createContext<VideoUploadContextData | undefined>(undefined);

interface VideoUploadProviderProps {
  courseId: string;
  children?: React.ReactNode;
}

/**
 * Uploads of video files on the videos page.
 *
 * React Query only runs the requests (see the upload mutations in
 * `data/apiHooks.ts`). The abort controllers that let the user cancel uploads,
 * and the status of each upload, live here.
 */
export const VideoUploadProvider = ({ courseId, children }: VideoUploadProviderProps) => {
  const controllersRef = useRef<AbortController[]>([]);
  // The ref is read by the cancel and page-unload handlers; the state is what gets rendered.
  const uploadDataRef = useRef<UploadData>({});
  const [uploadData, setUploadDataState] = useState<UploadData>({});
  const [uploadCount, setUploadCount] = useState(0);
  const [addStatus, setAddStatus] = useState('');
  const [addErrors, setAddErrors] = useState<string[]>([]);

  const createUpload = useCreateVideoUpload(courseId);
  const uploadFile = useUploadVideoFile();
  const sendStatus = useSendVideoUploadStatus(courseId);
  const addUploadedVideos = useAddUploadedVideos(courseId);

  const setUploadData = (update: (data: UploadData) => UploadData) => {
    uploadDataRef.current = update(uploadDataRef.current);
    setUploadDataState(uploadDataRef.current);
  };

  const setUploadEntry = (key: string, entry: UploadEntry, previousKey?: string) => {
    setUploadData((data) => {
      const newData = { ...data };
      if (previousKey) {
        delete newData[previousKey];
      }
      newData[key] = entry;
      return newData;
    });
  };

  const addError = (message: string) => setAddErrors((errors) => [...errors, message]);

  const reportStatus = (edxVideoId: string, message: string, status: string) =>
    // Reporting is best effort: a failure here must not change the outcome of the upload.
    sendStatus.mutateAsync({ edxVideoId, message, status }).catch(() => {});

  const uploadOne = async (file: File, idx: number): Promise<boolean> => {
    const name = file?.name || `Video ${idx + 1}`;
    const key = `video_${idx}`;

    const createController = new AbortController();
    controllersRef.current.push(createController);
    let edxVideoId: string;
    let uploadUrl: string;
    try {
      ({ edxVideoId, uploadUrl } = await createUpload.mutateAsync({ file, signal: createController.signal }));
    } catch {
      addError(`Failed to add ${file.name}.`);
      setUploadEntry(key, { name, status: RequestStatus.FAILED });
      return false;
    }

    setUploadEntry(edxVideoId, { name, status: RequestStatus.IN_PROGRESS }, key);
    const uploadController = new AbortController();
    controllersRef.current.push(uploadController);
    try {
      await uploadFile.mutateAsync({ uploadUrl, file, signal: uploadController.signal });
      setUploadEntry(edxVideoId, { name, status: RequestStatus.SUCCESSFUL });
      await reportStatus(edxVideoId, 'Upload completed', 'upload_completed');
      return true;
    } catch (error) {
      const { response } = error as { response?: { status?: number; data?: { error?: string; }; }; };
      if (response?.status === 413) {
        addError(response.data?.error ?? `Failed to upload ${file.name}.`);
      } else {
        addError(`Failed to upload ${file.name}.`);
        setUploadEntry(edxVideoId, { name, status: RequestStatus.FAILED });
      }
      await reportStatus(edxVideoId, 'Upload failed', 'upload_failed');
      return false;
    }
  };

  const uploadVideos = async (files: File[]) => {
    setAddErrors([]);
    setUploadCount(files.length);
    setUploadData(() =>
      Object.fromEntries(files.map((file, idx) => [
        `video_${idx}`,
        { name: file?.name || `Video ${idx + 1}`, status: RequestStatus.PENDING },
      ]))
    );
    setAddStatus(RequestStatus.IN_PROGRESS);

    const results = await Promise.all(files.map(uploadOne));
    let hasFailure = results.includes(false);

    try {
      await addUploadedVideos.mutateAsync();
    } catch {
      hasFailure = true;
      addError('Failed to load videos');
    }

    setAddStatus(hasFailure ? RequestStatus.FAILED : RequestStatus.SUCCESSFUL);
    setUploadData(() => ({}));
    setUploadCount(0);
  };

  const cancelUploads = () => {
    controllersRef.current.forEach(controller => controller.abort());
    controllersRef.current = [];
    Object.entries(uploadDataRef.current).forEach(([edxVideoId, { name, status }]) => {
      if (status === RequestStatus.IN_PROGRESS) {
        // eslint-disable-next-line @typescript-eslint/no-floating-promises
        reportStatus(edxVideoId, 'Upload failed', 'upload_failed');
        addError(`Cancelled upload for ${name}.`);
      }
    });
    setAddStatus(RequestStatus.FAILED);
  };

  const markUploadsFailed = () => {
    Object.keys(uploadDataRef.current).forEach((edxVideoId) => {
      // eslint-disable-next-line @typescript-eslint/no-floating-promises
      reportStatus(edxVideoId, 'Upload failed', 'upload_failed');
      setAddStatus('');
    });
  };

  const resetAddErrors = useCallback(() => setAddErrors([]), []);

  const context = useMemo<VideoUploadContextData>(() => ({
    uploadData,
    uploadCount,
    addStatus,
    addErrors,
    uploadVideos,
    cancelUploads,
    markUploadsFailed,
    resetAddErrors,
  }), [uploadData, uploadCount, addStatus, addErrors, courseId]);

  return (
    <VideoUploadContext.Provider value={context}>
      {children}
    </VideoUploadContext.Provider>
  );
};

export function useVideoUploadContext(): VideoUploadContextData {
  const ctx = useContext(VideoUploadContext);
  if (ctx === undefined) {
    /* istanbul ignore next */
    throw new Error('useVideoUploadContext() was used in a component without a <VideoUploadProvider> ancestor.');
  }
  return ctx;
}
