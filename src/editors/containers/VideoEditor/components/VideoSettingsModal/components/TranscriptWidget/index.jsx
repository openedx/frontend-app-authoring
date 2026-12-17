import React from 'react';
import {
  FormattedMessage,
  useIntl,
} from '@edx/frontend-platform/i18n';
import {
  Form,
  Button,
  Stack,
  Icon,
  OverlayTrigger,
  Tooltip,
  ActionRow,
  Card,
} from '@openedx/paragon';
import { Add, InfoOutline } from '@openedx/paragon/icons';

import { useEditorContext } from '@src/editors/EditorContext';
import ErrorAlert from '@src/editors/sharedComponents/ErrorAlerts/ErrorAlert';
import CollapsibleFormWidget from '@src/editors/sharedComponents/CollapsibleFormWidget/CollapsibleFormWidget';

import { ErrorContext } from '@src/editors/containers/VideoEditor/hooks';
import { useVideoEditor } from '@src/editors/containers/VideoEditor/VideoEditorContext';
import ImportTranscriptCard from './ImportTranscriptCard';
import Transcript from './Transcript';
import { hasTranscripts, transcriptLanguages } from './transcriptLanguages';
import messages from './messages';

export const hooks = {
  transcriptLanguages,
  hasTranscripts,
  onAddNewTranscript: ({ transcripts, updateField }) => {
    // keep blank lang code for now, will be updated once lang is selected.
    if (!transcripts) {
      updateField({ transcripts: [''] });
      return;
    }
    const newTranscripts = [...transcripts, ''];
    updateField({ transcripts: newTranscripts });
  },
};

/**
 * Collapsible Form widget controlling video transcripts
 */
const TranscriptWidget = () => {
  const intl = useIntl();
  const { shouldCreateBlock: isCreateWorkflow } = useEditorContext();
  const {
    state: {
      transcripts,
      selectedVideoTranscriptUrls,
      allowTranscriptDownloads,
      showTranscriptByDefault,
      allowTranscriptImport,
    },
    updateField,
    isTranscriptUploadError: isUploadError,
    isTranscriptDeleteError: isDeleteError,
  } = useVideoEditor();
  const [error] = React.useContext(ErrorContext).transcripts;
  const [showImportCard, setShowImportCard] = React.useState(true);
  const fullTextLanguages = hooks.transcriptLanguages(transcripts, intl);

  if (isCreateWorkflow) {
    return (
      <div className="mr-4 ml-4">
        <Card className="bg-light-200">
          <Card.Section
            title={
              <div className="text-gray-500">
                {intl.formatMessage(messages.title)}
              </div>
            }
          >
            <div className="d-flex justify-content-around text-gray-700 pb-4 x-small">
              {intl.formatMessage(messages.videoCreationWarning)}
            </div>
          </Card.Section>
        </Card>
      </div>
    );
  }

  return (
    <CollapsibleFormWidget
      fontSize="x-small"
      isError={Object.keys(error).length !== 0}
      subtitle={fullTextLanguages}
      title={intl.formatMessage(messages.title)}
    >
      <ErrorAlert
        hideHeading
        isError={isUploadError}
      >
        <FormattedMessage {...messages.uploadTranscriptError} />
      </ErrorAlert>
      <ErrorAlert
        hideHeading
        isError={isDeleteError}
      >
        <FormattedMessage {...messages.deleteTranscriptError} />
      </ErrorAlert>
      <Stack gap={3}>
        {hooks.hasTranscripts(transcripts) ?
          (
            <Form.Group className="border-primary-100 border-bottom">
              {transcripts.map((language, index) => (
                <Transcript
                  key={language}
                  language={language}
                  transcriptUrl={selectedVideoTranscriptUrls?.[language]}
                  index={index}
                />
              ))}
              <ActionRow className="mt-3.5">
                <Form.Checkbox
                  checked={allowTranscriptDownloads}
                  className="decorative-control-label"
                  onChange={(e) => updateField({ allowTranscriptDownloads: e.target.checked })}
                >
                  <div className="small text-gray-700">
                    <FormattedMessage {...messages.allowDownloadCheckboxLabel} />
                  </div>
                </Form.Checkbox>
                <OverlayTrigger
                  key="top"
                  placement="top"
                  overlay={
                    <Tooltip id="tooltip-top">
                      <FormattedMessage {...messages.tooltipMessage} />
                    </Tooltip>
                  }
                >
                  <Icon src={InfoOutline} style={{ height: '16px', width: '16px' }} />
                </OverlayTrigger>
                <ActionRow.Spacer />
              </ActionRow>
              <Form.Checkbox
                checked={showTranscriptByDefault}
                className="mt-3 decorative-control-label"
                onChange={(e) => updateField({ showTranscriptByDefault: e.target.checked })}
              >
                <div className="small text-gray-700">
                  <FormattedMessage {...messages.showByDefaultCheckboxLabel} />
                </div>
              </Form.Checkbox>
            </Form.Group>
          ) :
          (
            <>
              <FormattedMessage {...messages.addFirstTranscript} />
              {showImportCard && allowTranscriptImport
                ? <ImportTranscriptCard setOpen={setShowImportCard} />
                : null}
            </>
          )}
        <div className="mt-2">
          <Button
            className="text-primary-500 font-weight-bold justify-content-start pl-0"
            size="sm"
            iconBefore={Add}
            variant="link"
            onClick={() => hooks.onAddNewTranscript({ transcripts, updateField })}
          >
            <FormattedMessage {...messages.uploadButtonLabel} />
          </Button>
        </div>
      </Stack>
    </CollapsibleFormWidget>
  );
};

export default TranscriptWidget;
