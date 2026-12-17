import { useState } from 'react';
import { useIntl } from '@edx/frontend-platform/i18n';
import { Error as ErrorIcon } from '@openedx/paragon/icons';

import AlertMessage from '@src/generic/alert-message';
import DeleteModal from '@src/generic/delete-modal/DeleteModal';
import { useCompetencyAssociations } from '@src/taxonomy/competency-management/CompetencyAssociationsContext';
import { RemovalFailure } from '@src/taxonomy/competency-management/constants';
import messages from './messages';
import { describeRemoval } from './utils';

/** Confirms removals on the Competency Management page, driven by the provider's `removalDialogState`.
 * While the request runs, Cancel and Escape do nothing. A failed request keeps the dialog open with an alert, and
 * Remove retries. The ticket says the author is not told whether a removal deletes or archives, and the page does that
 * by ignoring the delete endpoints' `archived` flag.
 */
const RemovalConfirmationModal = () => {
  const intl = useIntl();
  const {
    removalDialogState,
    confirmRemoval,
    cancelRemoval,
    competencyName,
  } = useCompetencyAssociations();
  const [isRemoving, setIsRemoving] = useState(false);

  if (!removalDialogState) {
    return null;
  }

  const handleConfirm = async () => {
    setIsRemoving(true);
    try {
      await confirmRemoval();
    } finally {
      setIsRemoving(false);
    }
  };

  const { summary, failure } = removalDialogState;
  const { title, failedTitle, details } = describeRemoval(intl, summary, competencyName);

  return (
    <DeleteModal
      isOpen
      close={cancelRemoval}
      onDeleteSubmit={handleConfirm}
      isPending={isRemoving}
      btnLabel={intl.formatMessage(messages.removeDialogButton)}
      title={title}
      description={
        <>
          {failure && (
            <AlertMessage
              variant="danger"
              icon={ErrorIcon}
              title={failedTitle}
              description={intl.formatMessage(
                failure === RemovalFailure.PartlyRemoved
                  ? messages.partlyRemovedMessage
                  : messages.nothingRemovedMessage,
              )}
            />
          )}
          {details && <p>{details}</p>}
          <p className="mb-0">{intl.formatMessage(messages.removalCannotBeUndoneMessage)}</p>
        </>
      }
    />
  );
};

export default RemovalConfirmationModal;
