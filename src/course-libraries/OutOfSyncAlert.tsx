import React, { useEffect, useMemo } from 'react';
import { FormattedMessage } from '@edx/frontend-platform/i18n';
import { Button } from '@openedx/paragon';
import { Loop } from '@openedx/paragon/icons';
import AlertMessage from '@src/generic/alert-message';
import { useCourseUserPermissions, useLibraryViewPermissions } from '@src/authz/hooks';
import { getLibraryUpdatesPermissions } from '@src/authz/permissionHelpers';
import { useEntityLinksSummaryByDownstreamContext } from './data/apiHooks';
import messages from './messages';

interface OutOfSyncAlertProps {
  showAlert: boolean;
  setShowAlert: React.Dispatch<React.SetStateAction<boolean>>;
  courseId: string;
  onDismiss?: () => void;
  onReview: () => void;
}
/**
 * Shows an alert when library components used in the current course were updated and the blocks
 * in course can be updated. Following are the conditions for displaying the alert.
 *
 * * The alert is displayed if components are out of sync.
 * * If the user clicks on dismiss button, the state of dismiss is stored in localstorage of user
 *   in this format: outOfSyncCountAlert-${courseId} = <datetime value in milliseconds>.
 * * If there are not new published components for the course and the user opens outline
 *   in the same browser, they don't see the alert again.
 * * If there is a new published component upstream, the alert is displayed again.
 */
export const OutOfSyncAlert: React.FC<OutOfSyncAlertProps> = ({
  showAlert,
  setShowAlert,
  courseId,
  onDismiss,
  onReview,
}) => {
  const { data, isPending } = useEntityLinksSummaryByDownstreamContext(courseId);
  const outOfSyncCount = data?.reduce((count, lib) => count + (lib.readyToSyncCount || 0), 0);
  const lastPublishedDate = data?.map(lib => new Date(lib.lastPublishedAt || 0).getTime())
    .reduce((acc, lastPublished) => Math.max(lastPublished, acc), 0);
  const alertKey = `outOfSyncCountAlert-${courseId}`;
  const {
    isLoading: isLoadingCoursePermissions,
    canViewLibraryUpdates,
    canManageLibraryUpdates,
  } = useCourseUserPermissions(courseId, getLibraryUpdatesPermissions(courseId));

  // Updates can only be reviewed with permission to view their source library, so the Review
  // action is only offered when the user can view at least one library with pending updates.
  const outOfSyncLibraryKeys = useMemo(
    () => (data || []).filter((lib) => (lib.readyToSyncCount || 0) > 0).map((lib) => lib.upstreamContextKey),
    [data],
  );
  const {
    data: libraryViewPermissions,
    isLoading: isLoadingLibraryPermissions,
  } = useLibraryViewPermissions(outOfSyncLibraryKeys);
  const canReviewUpdates = canViewLibraryUpdates
    && outOfSyncLibraryKeys.some((key) => !!libraryViewPermissions?.[key]);

  useEffect(() => {
    if (isPending) {
      return;
    }
    if (outOfSyncCount === 0) {
      localStorage.removeItem(alertKey);
      setShowAlert(false);
      return;
    }
    const dismissedAlertDate = parseInt(localStorage.getItem(alertKey) ?? '0', 10);

    setShowAlert((lastPublishedDate ?? 0) > dismissedAlertDate);
  }, [outOfSyncCount, lastPublishedDate, isPending, data]);

  const dismissAlert = () => {
    setShowAlert(false);
    localStorage.setItem(alertKey, Date.now().toString());
    onDismiss?.();
  };

  // Wait for the permissions so the alert doesn't flash a restricted message first.
  if (isLoadingCoursePermissions || isLoadingLibraryPermissions) {
    return null;
  }

  let titleMessage = messages.outOfSyncCountAlertTitle;
  if (!canReviewUpdates) {
    titleMessage = messages.outOfSyncCountAlertTitleNoLibraryAccess;
  } else if (!canManageLibraryUpdates) {
    titleMessage = messages.outOfSyncCountAlertTitleReadOnly;
  }

  return (
    <AlertMessage
      title={<FormattedMessage {...titleMessage} values={{ outOfSyncCount }} />}
      dismissible
      show={showAlert}
      icon={Loop}
      variant="info"
      onClose={dismissAlert}
      actions={canReviewUpdates ?
        [
          <Button key="review-btn" onClick={onReview}>
            <FormattedMessage {...messages.outOfSyncCountAlertReviewBtn} />
          </Button>,
        ] :
        undefined}
    />
  );
};
