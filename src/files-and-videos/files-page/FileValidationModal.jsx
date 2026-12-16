import React, { useEffect } from 'react';
import PropTypes from 'prop-types';
import { FormattedMessage, useIntl } from '@edx/frontend-platform/i18n';
import {
  ActionRow,
  Button,
  ModalDialog,
  useToggle,
} from '@openedx/paragon';

import { useFilesPageContext } from './FilesPageContext';
import messages from './messages';

/** Whether the names look the same, even if they use different Unicode normalization forms. */
const isSameName = (name1, name2) => name1.normalize('NFC') === name2.normalize('NFC');

const FileValidationModal = ({
  handleFileOverwrite,
}) => {
  const intl = useIntl();
  const [isOpen, open, close] = useToggle();

  const { duplicateFiles } = useFilesPageContext();

  useEffect(() => {
    if (duplicateFiles.length > 0) {
      open();
    }
  }, [duplicateFiles]);

  return (
    <ModalDialog
      title={intl.formatMessage(messages.overwriteModalTitle)}
      isOpen={isOpen}
      onClose={close}
      isOverflowVisible={false}
    >
      <ModalDialog.Header>
        <ModalDialog.Title>
          <FormattedMessage {...messages.overwriteModalTitle} />
        </ModalDialog.Title>
      </ModalDialog.Header>
      <ModalDialog.Body>
        <FormattedMessage {...messages.overwriteConfirmMessage} />
        <ul className="mt-2">
          {duplicateFiles.map(({ file, existingDisplayName }) => (
            <li key={file.name}>
              {isSameName(file.name, existingDisplayName) ? file.name : (
                <FormattedMessage
                  {...messages.overwriteDifferentName}
                  values={{ fileName: file.name, existingFileName: existingDisplayName }}
                />
              )}
            </li>
          ))}
        </ul>
      </ModalDialog.Body>
      <ModalDialog.Footer>
        <ActionRow>
          <ModalDialog.CloseButton variant="tertiary">
            <FormattedMessage {...messages.cancelOverwriteButtonLabel} />
          </ModalDialog.CloseButton>
          <Button onClick={() => handleFileOverwrite(close, duplicateFiles)}>
            <FormattedMessage {...messages.confirmOverwriteButtonLabel} />
          </Button>
        </ActionRow>
      </ModalDialog.Footer>
    </ModalDialog>
  );
};

FileValidationModal.propTypes = {
  handleFileOverwrite: PropTypes.func.isRequired,
};

export default FileValidationModal;
