import type { AxiosError } from 'axios';

import { RequestStatus, type RequestStatusType } from '@src/data/constants';

/**
 * The shared file table and error alerts take the state of the list of files as a
 * `RequestStatus` string. This derives it from the state of `useCourseAssets()`.
 */
export const getAssetsLoadingStatus = ({
  isPending,
  isError,
  error,
  isFetchNextPageError,
}: {
  isPending: boolean;
  isError: boolean;
  error: Error | null;
  isFetchNextPageError: boolean;
}): RequestStatusType => {
  if (isError) {
    if (isFetchNextPageError) {
      return RequestStatus.PARTIAL_FAILURE;
    }
    if ((error as AxiosError | null)?.response?.status === 403) {
      return RequestStatus.DENIED;
    }
    return RequestStatus.FAILED;
  }
  if (isPending) {
    return RequestStatus.IN_PROGRESS;
  }
  return RequestStatus.SUCCESSFUL;
};
