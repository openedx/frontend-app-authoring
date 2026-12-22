import React from 'react';

import {
  Button,
  Stack,
  Icon,
  IconButton,
  Dropdown,
  ActionRow,
} from '@openedx/paragon';
import { FileUpload, MoreHoriz } from '@openedx/paragon/icons';
import { FormattedMessage, useIntl } from '@edx/frontend-platform/i18n';

import { useEditorContext } from '@src/editors/EditorContext';
import { FileInput } from '@src/editors/sharedComponents/FileInput';
import ErrorAlert from '@src/editors/sharedComponents/ErrorAlerts/ErrorAlert';
import UploadErrorAlert from '@src/editors/sharedComponents/ErrorAlerts/UploadErrorAlert';
import CollapsibleFormWidget from '@src/editors/sharedComponents/CollapsibleFormWidget/CollapsibleFormWidget';
import { ErrorContext } from '@src/editors/containers/VideoEditor/hooks';
import { useVideoEditor } from '@src/editors/containers/VideoEditor/VideoEditorContext';
import { getHandoutDownloadUrl } from '@src/editors/containers/VideoEditor/data/videoState';
import messages from './messages';
import * as hooks from './hooks';

/**
 * Collapsible Form widget controlling video handouts
 */
const HandoutWidget = () => {
  const intl = useIntl();
  const { isLibrary } = useEditorContext();
  const {
    state: { handout, handoutUrl },
    updateField,
    uploadHandout,
    isHandoutUploadError: isUploadError,
  } = useVideoEditor();
  const [error] = React.useContext(ErrorContext).handout;
  const { fileSizeError } = hooks.fileSizeError();
  const fileInput = hooks.fileInput({ fileSizeError, uploadHandout });
  const handoutName = hooks.parseHandoutName({ handout });
  const downloadLink = getHandoutDownloadUrl({ handout, handoutUrl });

  return (!isLibrary ?
    (
      <CollapsibleFormWidget
        fontSize="x-small"
        isError={Object.keys(error).length !== 0}
        title={intl.formatMessage(messages.titleLabel)}
        subtitle={handoutName}
      >
        <ErrorAlert
          dismissError={fileSizeError.dismiss}
          hideHeading
          isError={fileSizeError.show}
        >
          <FormattedMessage {...messages.fileSizeError} />
        </ErrorAlert>
        <UploadErrorAlert isUploadError={isUploadError} message={messages.uploadHandoutError} />
        <FileInput fileInput={fileInput} />
        {handout ?
          (
            <Stack gap={3}>
              <ActionRow className="border border-gray-300 rounded px-3 py-2">
                {handoutName}
                <ActionRow.Spacer />
                <Dropdown>
                  <Dropdown.Toggle
                    id="dropdown-toggle-with-iconbutton-video-transcript-widget"
                    as={IconButton}
                    src={MoreHoriz}
                    iconAs={Icon}
                    variant="primary"
                    alt="Actions dropdown"
                  />
                  <Dropdown.Menu className="video_handout Action Menu">
                    <Dropdown.Item
                      key="handout-actions-replace"
                      onClick={fileInput.click}
                    >
                      <FormattedMessage {...messages.replaceHandout} />
                    </Dropdown.Item>
                    <Dropdown.Item key="handout-actions-download" target="_blank" href={downloadLink}>
                      <FormattedMessage {...messages.downloadHandout} />
                    </Dropdown.Item>
                    <Dropdown.Item
                      key="handout-actions-delete"
                      onClick={() => updateField({ handout: null, handoutUrl: null })}
                    >
                      <FormattedMessage {...messages.deleteHandout} />
                    </Dropdown.Item>
                  </Dropdown.Menu>
                </Dropdown>
              </ActionRow>
              <FormattedMessage {...messages.handoutHelpMessage} />
            </Stack>
          ) :
          (
            <Stack gap={3}>
              <FormattedMessage {...messages.addHandoutMessage} />
              <Button
                className="text-primary-500 font-weight-bold justify-content-start pl-0"
                size="sm"
                iconBefore={FileUpload}
                onClick={fileInput.click}
                variant="link"
              >
                <FormattedMessage {...messages.uploadButtonLabel} />
              </Button>
            </Stack>
          )}
      </CollapsibleFormWidget>
    ) :
    null);
};

export default HandoutWidget;
