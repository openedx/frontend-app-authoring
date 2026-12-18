import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import { isEmpty } from 'lodash';

import { RequestStatus, type RequestStatusType } from '@src/data/constants';

import type { DownloadRow } from './data/api';
import {
  useAddCourseAsset,
  useCheckUploadConflicts,
  useDeleteCourseAsset,
  useDownloadCourseAssets,
  useUpdateCourseAssetLock,
} from './data/apiHooks';

/** The error messages the page shows, per kind of operation. */
export interface FileErrors {
  add: string[];
  delete: string[];
  lock: string[];
  download: string[];
}

const noErrors: FileErrors = {
  add: [],
  delete: [],
  lock: [],
  download: [],
};

export interface FilesPageContextData {
  courseId: string;
  errors: FileErrors;
  /**
   * How the last lock or download went. The page shows their errors in one alert, and a new
   * operation has to bring a dismissed alert back, so this follows the operations and not the
   * error lists.
   */
  updateStatus: RequestStatusType | '';
  /** Clears the errors of one kind. Unknown kinds are ignored. */
  resetErrors: (errorType: string) => void;
  /** Files the user tried to upload that already exist in the course, keyed by name. */
  duplicateFiles: Record<string, File>;
  /** Uploads the given files, except those that already exist, which go to `duplicateFiles`. */
  addFiles: (files: File[]) => Promise<void>;
  /** Uploads the given files, replacing the existing ones with the same name. */
  overwriteFiles: (files: Record<string, File>) => void;
  deleteFile: (assetId: string) => Promise<void>;
  lockFile: (assetId: string, locked: boolean) => Promise<void>;
  downloadFiles: (rows: DownloadRow[]) => Promise<void>;
}

/**
 * Files Page Context.
 * Holds what the user is doing on the course Files page: the uploads, deletions and other
 * changes they start, and the errors those run into. The files themselves come from
 * `useCourseAssets()`.
 *
 * Get this using `useFilesPageContext()`
 */
const FilesPageContext = createContext<FilesPageContextData | undefined>(undefined);

interface FilesPageProviderProps {
  courseId: string;
  children?: React.ReactNode;
}

export const FilesPageProvider = ({ courseId, children }: FilesPageProviderProps) => {
  const [errors, setErrors] = useState<FileErrors>(noErrors);
  const [duplicateFiles, setDuplicateFiles] = useState<Record<string, File>>({});
  const [updateStatus, setUpdateStatus] = useState<RequestStatusType | ''>('');

  // `mutateAsync` keeps its identity across renders, so the handlers below only depend on state.
  const { mutateAsync: checkUploadConflicts } = useCheckUploadConflicts(courseId);
  const { mutateAsync: addAsset } = useAddCourseAsset(courseId);
  const { mutateAsync: deleteAsset } = useDeleteCourseAsset(courseId);
  const { mutateAsync: updateAssetLock } = useUpdateCourseAssetLock(courseId);
  const { mutateAsync: downloadAssets } = useDownloadCourseAssets(courseId);

  const addError = useCallback((errorType: keyof FileErrors, message: string) => {
    setErrors(prev => ({ ...prev, [errorType]: [...prev[errorType], message] }));
  }, []);

  const resetErrors = useCallback((errorType: string) => {
    setErrors(prev => (errorType in prev ? { ...prev, [errorType]: [] } : prev));
  }, []);

  const uploadFile = async (file: File) => {
    try {
      await addAsset(file);
    } catch (error) {
      const response = (error as { response?: { status: number; data?: { error?: string; }; }; }).response;
      if (response?.status === 413) {
        addError('add', response.data?.error ?? '');
      } else {
        addError('add', `Failed to add ${file.name}.`);
      }
    }
  };

  const addFiles = async (files: File[]) => {
    resetErrors('add');
    setDuplicateFiles({});
    let conflicts: Record<string, File>;
    let newFiles: File[];
    try {
      [conflicts, newFiles] = await checkUploadConflicts(files);
    } catch {
      files.forEach(file => addError('add', `Failed to validate ${file.name}.`));
      return;
    }
    newFiles.forEach(file => uploadFile(file));
    if (!isEmpty(conflicts)) {
      setDuplicateFiles(conflicts);
    }
  };

  const overwriteFiles = (files: Record<string, File>) => {
    Object.values(files).forEach(file => uploadFile(file));
  };

  const deleteFile = async (assetId: string) => {
    try {
      await deleteAsset(assetId);
    } catch {
      addError('delete', `Failed to delete file id ${assetId}.`);
    }
  };

  const lockFile = async (assetId: string, locked: boolean) => {
    resetErrors('lock');
    setUpdateStatus(RequestStatus.IN_PROGRESS);
    try {
      await updateAssetLock({ assetId, locked });
      setUpdateStatus(RequestStatus.SUCCESSFUL);
    } catch {
      addError('lock', `Failed to ${locked ? 'lock' : 'unlock'} file id ${assetId}.`);
      setUpdateStatus(RequestStatus.FAILED);
    }
  };

  const downloadFiles = async (rows: DownloadRow[]) => {
    setUpdateStatus(RequestStatus.IN_PROGRESS);
    const downloadErrors = await downloadAssets(rows);
    downloadErrors.forEach(message => addError('download', message));
    setUpdateStatus(downloadErrors.length > 0 ? RequestStatus.FAILED : RequestStatus.SUCCESSFUL);
  };

  const context = useMemo<FilesPageContextData>(() => ({
    courseId,
    errors,
    updateStatus,
    resetErrors,
    duplicateFiles,
    addFiles,
    overwriteFiles,
    deleteFile,
    lockFile,
    downloadFiles,
  }), [courseId, errors, updateStatus, duplicateFiles]);

  return (
    <FilesPageContext.Provider value={context}>
      {children}
    </FilesPageContext.Provider>
  );
};

export function useFilesPageContext(): FilesPageContextData {
  const ctx = useContext(FilesPageContext);
  if (ctx === undefined) {
    /* istanbul ignore next */
    throw new Error('useFilesPageContext() was used in a component without a <FilesPageProvider> ancestor.');
  }
  return ctx;
}
