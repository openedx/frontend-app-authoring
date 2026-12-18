import { RequestStatus, type RequestStatusType } from '@src/data/constants';
import { EditFileErrors } from '@src/files-and-videos/generic';

import { useFilesPageContext } from './FilesPageContext';

const loadingErrorMessages: Partial<Record<RequestStatusType, string>> = {
  [RequestStatus.FAILED]: 'Failed to load all files.',
  [RequestStatus.PARTIAL_FAILURE]: 'Failed to load remaining files.',
};

const statusOf = (errorList: string[]) => (
  errorList.length > 0 ? RequestStatus.FAILED : RequestStatus.SUCCESSFUL
);

interface FilesPageErrorsProps {
  /** The state of the list of files, from `getAssetsLoadingStatus()`. */
  loadingStatus: RequestStatusType;
}

/** The error alerts at the top of the Files page. */
const FilesPageErrors = ({ loadingStatus }: FilesPageErrorsProps) => {
  const { errors, updateStatus, resetErrors } = useFilesPageContext();

  return (
    <EditFileErrors
      resetErrors={({ errorType }: { errorType: string; }) => resetErrors(errorType)}
      errorMessages={{ ...errors, loading: loadingErrorMessages[loadingStatus] ?? '' }}
      addFileStatus={statusOf(errors.add)}
      deleteFileStatus={statusOf(errors.delete)}
      updateFileStatus={updateStatus}
      loadingStatus={loadingStatus}
    />
  );
};

export default FilesPageErrors;
