import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import moment from 'moment';
import Cookies from 'universal-cookie';
import { useIntl } from '@openedx/frontend-base';

import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import { getCmsUrl } from '@src/urls';
import { useExportStatus, useInvalidateExportStatus, useStartCourseExporting } from './data/apiHooks';
import { EXPORT_STAGES, LAST_EXPORT_COOKIE_NAME } from './data/constants';
import messages from './messages';
import { setExportCookie } from './utils';

export type CourseExportContextData = {
  currentStage: number;
  exportTriggered: boolean;
  fetchExportErrorMessage?: string;
  errorUnitUrl?: string;
  anyRequestInProgress: boolean;
  anyRequestFailed: boolean;
  isLoadingDenied: boolean;
  successDate?: number;
  handleStartExportingCourse: () => void;
  downloadPath?: string;
};

/**
 * Course Export Context.
 * Always available when we're in the context of the Course Export Page.
 *
 * Get this using `useCourseExportContext()`
 */
const CourseExportContext = createContext<CourseExportContextData | undefined>(undefined);

type CourseExportProviderProps = {
  children?: React.ReactNode;
};

export const CourseExportProvider = ({ children }: CourseExportProviderProps) => {
  const intl = useIntl();
  const { courseId } = useCourseAuthoringContext();
  const cookies = new Cookies();
  // The cookie is scoped to the browser path this page opened at (the site's basename included), the one it is read
  // back on. Taken now, because Studio may accept the export after the user has gone on to another page of the site.
  const [cookiePath] = useState(() => window.location.pathname);

  const [isStopFetching, setStopFetching] = useState(false);
  const [exportTriggered, setExportTriggered] = useState(false);
  const [successDate, setSuccessDate] = useState<number>();

  const reset = () => {
    setStopFetching(false);
    setExportTriggered(false);
    setSuccessDate(undefined);
  };

  const exportMutation = useStartCourseExporting(courseId);
  // Only ask for the export status once Studio has accepted the request to start the export.
  // Until then, the status endpoint still reports the previous export of this course (if any),
  // which would show up as an immediate success with a link to the old file.
  const isExportStarted = exportTriggered && !exportMutation.isPending && !exportMutation.isError;
  const {
    data: exportStatus,
    isPending: isPendingExportStatus,
    isError: isErrorExportStatus,
    failureReason: exportStatusError,
  } = useExportStatus(courseId, isStopFetching, isExportStarted);
  const invalidateExportStatus = useInvalidateExportStatus(courseId);

  const currentStage = exportStatus?.exportStatus ?? 0;
  const anyRequestInProgress = exportMutation.isPending || isPendingExportStatus;
  const anyRequestFailed = exportMutation.isError || isErrorExportStatus;
  const isLoadingDenied = exportStatusError?.response?.status === 403;

  let fetchExportErrorMessage: string | undefined;
  let errorUnitUrl;
  if (exportStatus?.exportError) {
    fetchExportErrorMessage = exportStatus.exportError.rawErrorMsg ?? intl.formatMessage(messages.unknownError);
    errorUnitUrl = exportStatus.exportError.editUnitUrl;
  }

  // The download leaves the site: a URL on the CMS.
  const downloadPath = exportStatus?.exportOutput ? getCmsUrl(exportStatus.exportOutput) : undefined;

  // On mount, restore export state from the cookie set by a previous session,
  // so the stepper remains visible if the user navigates away and comes back.
  useEffect(() => {
    const cookieData = cookies.get(LAST_EXPORT_COOKIE_NAME);
    if (cookieData) {
      setExportTriggered(true);
      setSuccessDate(cookieData.date);
    }
  }, []);

  // Stop fetching the export status once the process has reached a terminal state:
  // successful completion, a network/request failure, or an application-level export error.
  useEffect(() => {
    if (currentStage === EXPORT_STAGES.SUCCESS || anyRequestFailed || fetchExportErrorMessage) {
      setStopFetching(true);
    }
  }, [currentStage, anyRequestFailed, fetchExportErrorMessage]);

  const handleStartExportingCourse = async () => {
    reset();
    invalidateExportStatus();
    setExportTriggered(true);
    await exportMutation.mutateAsync();
    const momentDate = moment().valueOf();
    setExportCookie(momentDate, cookiePath);
    setSuccessDate(momentDate);
  };

  const context = useMemo<CourseExportContextData>(() => ({
    currentStage,
    exportTriggered,
    fetchExportErrorMessage,
    errorUnitUrl,
    anyRequestFailed,
    isLoadingDenied,
    anyRequestInProgress,
    successDate,
    handleStartExportingCourse,
    downloadPath,
  }), [
    currentStage,
    exportTriggered,
    fetchExportErrorMessage,
    errorUnitUrl,
    anyRequestFailed,
    isLoadingDenied,
    anyRequestInProgress,
    successDate,
    handleStartExportingCourse,
    downloadPath,
  ]);

  return (
    <CourseExportContext.Provider value={context}>
      {children}
    </CourseExportContext.Provider>
  );
};

export function useCourseExportContext(): CourseExportContextData {
  const ctx = useContext(CourseExportContext);
  if (ctx === undefined) {
    /* istanbul ignore next */
    throw new Error('useCourseExportContext() was used in a component without a <CourseExportProvider> ancestor.');
  }
  return ctx;
}
