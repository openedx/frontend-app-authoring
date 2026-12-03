import React from 'react';
import PropTypes from 'prop-types';

import {
  Card,
  Button,
  IconButton,
  Icon,
  ActionRow,
} from '@openedx/paragon';
import { DeleteOutline } from '@openedx/paragon/icons';

import { FormattedMessage } from '@edx/frontend-platform/i18n';
import { useVideoEditor } from '@src/editors/containers/VideoEditor/VideoEditorContext';

import TranscriptActionMenu from './TranscriptActionMenu';
import LanguageSelector from './LanguageSelector';
import messages from './messages';

const Transcript = ({
  index,
  language,
  transcriptUrl,
}) => {
  const { deleteTranscript } = useVideoEditor();
  const [inDeleteConfirmation, setInDeleteConfirmation] = React.useState(false);
  const launchDeleteConfirmation = () => setInDeleteConfirmation(true);
  const cancelDelete = () => setInDeleteConfirmation(false);
  return (
    // eslint-disable-next-line react/jsx-no-useless-fragment
    <>
      {inDeleteConfirmation
        ? (
          <Card className="mb-2">
            <Card.Header title={<FormattedMessage {...messages.deleteConfirmationHeader} />} />
            <Card.Body>
              <Card.Section>
                <FormattedMessage {...messages.deleteConfirmationMessage} />
              </Card.Section>
              <Card.Footer>
                <Button variant="tertiary" className="mb-2 mb-sm-0" onClick={cancelDelete}>
                  <FormattedMessage {...messages.cancelDeleteLabel} />
                </Button>
                <Button
                  variant="danger"
                  className="mb-2 mb-sm-0"
                  onClick={() => {
                    deleteTranscript({ language });
                    // stop showing the card
                    cancelDelete();
                  }}
                >
                  <FormattedMessage {...messages.confirmDeleteLabel} />
                </Button>
              </Card.Footer>
            </Card.Body>
          </Card>
        )
        : (
          <ActionRow>
            <LanguageSelector
              title={index}
              language={language}
            />
            <ActionRow.Spacer />
            {language === '' ?
              (
                <IconButton
                  iconAs={Icon}
                  src={DeleteOutline}
                  onClick={() => launchDeleteConfirmation()}
                />
              ) :
              (
                <TranscriptActionMenu
                  index={index}
                  language={language}
                  transcriptUrl={transcriptUrl}
                  launchDeleteConfirmation={launchDeleteConfirmation}
                />
              )}
          </ActionRow>
        )}
    </>
  );
};

Transcript.defaultProps = {
  transcriptUrl: undefined,
};

Transcript.propTypes = {
  index: PropTypes.number.isRequired,
  language: PropTypes.string.isRequired,
  transcriptUrl: PropTypes.string,
};

export default Transcript;
