import React from 'react';
import PropTypes from 'prop-types';

import { FormattedMessage } from '@edx/frontend-platform/i18n';
import {
  ActionRow,
  Button,
  Icon,
  IconButton,
  Stack,
} from '@openedx/paragon';
import { Close } from '@openedx/paragon/icons';

import { useVideoEditor } from '@src/editors/containers/VideoEditor/VideoEditorContext';
import messages from './messages';

const ImportTranscriptCard = ({
  setOpen,
}) => {
  const { importTranscript } = useVideoEditor();
  return (
    <Stack gap={3} className="border rounded border-primary-200 p-4">
      <ActionRow className="h5">
        <FormattedMessage {...messages.importHeader} />
        <ActionRow.Spacer />
        <IconButton
          src={Close}
          iconAs={Icon}
          onClick={() => setOpen(false)}
        />
      </ActionRow>
      <FormattedMessage {...messages.importMessage} />
      <Button
        variant="outline-primary"
        size="sm"
        onClick={() => importTranscript()}
      >
        <FormattedMessage {...messages.importButtonLabel} />
      </Button>
    </Stack>
  );
};

ImportTranscriptCard.defaultProps = {
  setOpen: true,
};

ImportTranscriptCard.propTypes = {
  setOpen: PropTypes.func,
};

export default ImportTranscriptCard;
