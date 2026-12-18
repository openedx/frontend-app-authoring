import { useIntl } from '@edx/frontend-platform/i18n';
import { Icon } from '@openedx/paragon';
import { ClosedCaptionOff, ClosedCaption } from '@openedx/paragon/icons';
import PropTypes from 'prop-types';
import React from 'react';
import messages from '../messages';
import { hasTranscripts, transcriptLanguages } from '../TranscriptWidget/transcriptLanguages';

const LanguageNamesWidget = ({ transcripts }) => {
  const intl = useIntl();
  let icon = ClosedCaptionOff;
  let message = intl.formatMessage(messages.noTranscriptsAdded);

  if (hasTranscripts(transcripts)) {
    message = transcriptLanguages(transcripts, intl);
    icon = ClosedCaption;
  }

  return (
    <div className="d-flex flex-row align-items-center x-small">
      <Icon className="mr-1 text-primary-500" src={icon} />
      <span className="text-gray-700">{message}</span>
    </div>
  );
};

LanguageNamesWidget.propTypes = {
  transcripts: PropTypes.arrayOf(PropTypes.string).isRequired,
};

export default LanguageNamesWidget;
