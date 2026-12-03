import React from 'react';
import PropTypes from 'prop-types';

import { FormattedMessage } from '@edx/frontend-platform/i18n';
import { Dropdown, Icon, IconButton } from '@openedx/paragon';
import { MoreHoriz } from '@openedx/paragon/icons';

import { useEditorContext } from '@src/editors/EditorContext';
import { useHandlerUrl } from '@src/editors/data/apiHooks';
import { FileInput, fileInput } from '@src/editors/sharedComponents/FileInput';
import { useVideoEditor } from '@src/editors/containers/VideoEditor/VideoEditorContext';
import { buildTranscriptUrl, getTranscriptDownloadUrl } from '@src/editors/containers/VideoEditor/data/videoState';
import messages from './messages';

export const hooks = {
  replaceFileCallback: ({ language, replaceTranscript }) => (file) => {
    replaceTranscript({
      newFile: file,
      newFilename: file.name,
      language,
    });
  },
};

const TranscriptActionMenu = ({
  index,
  language,
  transcriptUrl,
  launchDeleteConfirmation,
}) => {
  const { isLibrary, studioEndpointUrl, blockId } = useEditorContext();
  const { replaceTranscript } = useVideoEditor();
  const { data: transcriptHandlerUrl } = useHandlerUrl('studio_transcript');
  const input = fileInput({ onAddFile: hooks.replaceFileCallback({ language, replaceTranscript }) });
  const downloadLink = transcriptUrl
    ? buildTranscriptUrl({ studioEndpointUrl, transcriptUrl })
    : getTranscriptDownloadUrl({
      isLibrary,
      studioEndpointUrl,
      blockId,
      transcriptHandlerUrl,
      language,
    });
  return (
    <Dropdown>
      <Dropdown.Toggle
        id="dropdown-toggle-with-iconbutton-video-transcript-widget"
        as={IconButton}
        src={MoreHoriz}
        iconAs={Icon}
        variant="primary"
        alt="Actions dropdown"
      />
      <Dropdown.Menu className="video_transcript Action Menu">
        <Dropdown.Item
          key={`transcript-actions-${index}-replace`}
          onClick={input.click}
        >
          <FormattedMessage {...messages.replaceTranscript} />
        </Dropdown.Item>
        <Dropdown.Item key={`transcript-actions-${index}-download`} href={downloadLink}>
          <FormattedMessage {...messages.downloadTranscript} />
        </Dropdown.Item>
        <Dropdown.Item key={`transcript-actions-${index}-delete`} onClick={launchDeleteConfirmation}>
          <FormattedMessage {...messages.deleteTranscript} />
        </Dropdown.Item>
      </Dropdown.Menu>
      <FileInput fileInput={input} acceptedFiles=".srt" />
    </Dropdown>
  );
};

TranscriptActionMenu.defaultProps = {
  transcriptUrl: undefined,
};

TranscriptActionMenu.propTypes = {
  index: PropTypes.number.isRequired,
  language: PropTypes.string.isRequired,
  transcriptUrl: PropTypes.string,
  launchDeleteConfirmation: PropTypes.func.isRequired,
};

export default TranscriptActionMenu;
