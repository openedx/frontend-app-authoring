import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import type { StaticFileNotices } from '@src/course-outline/data/types';

import { getSavingErrorMessage } from './data/utils';

/** localStorage key that carries paste notices over to the page of a newly pasted unit. */
export const STATIC_FILE_NOTICES_STORAGE_KEY = 'staticFileNotices';

export interface MovedXBlockParams {
  isSuccess: boolean;
  isUndo: boolean;
  title: string;
  sourceLocator: string;
  targetParentLocator: string;
  currentParentLocator?: string;
}

const initialMovedXBlockParams: MovedXBlockParams = {
  isSuccess: false,
  isUndo: false,
  title: '',
  sourceLocator: '',
  targetParentLocator: '',
};

export interface CourseUnitContextData {
  /** Whether the unit title is being edited. */
  isTitleEditFormOpen: boolean;
  setIsTitleEditFormOpen: (isOpen: boolean) => void;
  /** The last component move (or undo), for the alert at the top of the page. */
  movedXBlockParams: MovedXBlockParams;
  updateMovedXBlockParams: (params: Partial<MovedXBlockParams>) => void;
  /** What Studio said about the files of the last pasted component. */
  staticFileNotices: StaticFileNotices | null;
  setStaticFileNotices: (notices: StaticFileNotices | null) => void;
  /**
   * Show the notices of the paste that created this unit, if any, and drop the others. Done
   * whenever the unit is loaded from scratch, like opening the page.
   */
  reloadStaticFileNotices: () => void;
  /** Whether the last save on this page failed, and the server's error message, if any. */
  isSavingFailed: boolean;
  savingErrorMessage?: string;
  reportSavingError: (error: unknown) => void;
  clearSavingError: () => void;
}

/**
 * Course Unit Context.
 * Holds the UI state of the unit page. The unit data itself comes from the queries in `data/apiHooks.ts`.
 *
 * Get this using `useCourseUnitContext()`
 */
const CourseUnitContext = createContext<CourseUnitContextData | undefined>(undefined);

const readStoredStaticFileNotices = (): StaticFileNotices | null => {
  const stored = localStorage.getItem(STATIC_FILE_NOTICES_STORAGE_KEY);
  localStorage.removeItem(STATIC_FILE_NOTICES_STORAGE_KEY);
  try {
    return stored ? JSON.parse(stored) : null;
  } catch {
    // istanbul ignore next: only a corrupted localStorage entry gets here
    return null;
  }
};

interface CourseUnitProviderProps {
  blockId: string;
  children?: React.ReactNode;
}

export const CourseUnitProvider = ({ blockId, children }: CourseUnitProviderProps) => {
  const [isTitleEditFormOpen, setIsTitleEditFormOpen] = useState(false);
  const [movedXBlockParams, setMovedXBlockParams] = useState<MovedXBlockParams>(initialMovedXBlockParams);
  const [staticFileNotices, setStaticFileNotices] = useState<StaticFileNotices | null>(null);
  const [savingError, setSavingError] = useState<{ message?: string; } | null>(null);

  const updateMovedXBlockParams = useCallback((params: Partial<MovedXBlockParams>) => {
    setMovedXBlockParams((prev) => ({ ...prev, ...params }));
  }, []);

  const reportSavingError = useCallback((error: unknown) => {
    setSavingError({ message: getSavingErrorMessage(error) });
  }, []);

  const clearSavingError = useCallback(() => setSavingError(null), []);

  const reloadStaticFileNotices = useCallback(() => {
    setStaticFileNotices(readStoredStaticFileNotices());
  }, []);

  // When a unit is opened, show the notices of the paste that created it, if any.
  useEffect(() => {
    reloadStaticFileNotices();
  }, [blockId]);

  const context = useMemo<CourseUnitContextData>(() => ({
    isTitleEditFormOpen,
    setIsTitleEditFormOpen,
    movedXBlockParams,
    updateMovedXBlockParams,
    staticFileNotices,
    setStaticFileNotices,
    reloadStaticFileNotices,
    isSavingFailed: savingError !== null,
    savingErrorMessage: savingError?.message,
    reportSavingError,
    clearSavingError,
  }), [
    isTitleEditFormOpen,
    movedXBlockParams,
    updateMovedXBlockParams,
    staticFileNotices,
    reloadStaticFileNotices,
    savingError,
    reportSavingError,
    clearSavingError,
  ]);

  return (
    <CourseUnitContext.Provider value={context}>
      {children}
    </CourseUnitContext.Provider>
  );
};

export function useCourseUnitContext(): CourseUnitContextData {
  const ctx = useContext(CourseUnitContext);
  if (ctx === undefined) {
    /* istanbul ignore next */
    throw new Error('useCourseUnitContext() was used in a component without a <CourseUnitProvider> ancestor.');
  }
  return ctx;
}

const noop = () => {};

/**
 * The functions that report a failed save to the unit page's error alert.
 *
 * Some unit components (such as the XBlock iframe) are also shown outside the unit page,
 * where there is no alert to report to: there, these functions do nothing.
 */
export const useSavingErrorHandlers = () => {
  const ctx = useContext(CourseUnitContext);
  return {
    reportSavingError: ctx?.reportSavingError ?? noop,
    clearSavingError: ctx?.clearSavingError ?? noop,
  };
};

/**
 * `reloadStaticFileNotices()` of the unit page, or a function that does nothing outside of it.
 */
export const useReloadStaticFileNotices = () => useContext(CourseUnitContext)?.reloadStaticFileNotices ?? noop;
