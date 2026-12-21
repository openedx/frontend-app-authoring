import { useIntl } from '@openedx/frontend-base';
import {
  Collapsible,
  Image,
  Stack,
  Hyperlink,
} from '@openedx/paragon';
import React from 'react';
import { useBlockTitle } from '@src/editors/data/apiHooks';
import LanguageNamesWidget from '@src/editors/sharedComponents/SelectionModal/LanguageNamesWidget';
import videoThumbnail from '../../../../../assets/videoThumbnail.svg';
import { useVideoEditor } from '../../../../VideoEditorContext';
import thumbnailMessages from '../ThumbnailWidget/messages';
import hooks from './hooks';

const VideoPreviewWidget = () => {
  const intl = useIntl();
  const { state: { thumbnail, videoSource, transcripts } } = useVideoEditor();
  const blockTitle = useBlockTitle();
  const imgRef = React.useRef();
  const videoType = intl.formatMessage(hooks.getVideoType(videoSource));
  const thumbnailImage = thumbnail || videoThumbnail;

  return (
    <Collapsible.Advanced
      className="collapsible-card rounded mx-4 my-3 px-4"
      defaultOpen
      open
    >
      <Collapsible.Body className="collapsible-body rounded px-0 py-4">
        <div className="d-flex flex-row">
          <Image
            thumbnail
            className="mr-3 px-6 py-4.5"
            ref={imgRef}
            src={thumbnailImage}
            alt={intl.formatMessage(thumbnailMessages.thumbnailAltText)}
            style={{
              maxWidth: '200px',
              minWidth: '200px',
              minHeight: '112px',
              maxHeight: '112px',
            }}
          />
          <Stack gap={1} className="justify-content-center">
            <h4 className="text-primary mb-0">{blockTitle}</h4>
            <LanguageNamesWidget transcripts={transcripts} />
            {videoType && videoSource && (
              <Hyperlink
                className="text-primary x-small"
                destination={videoSource}
                target="_blank"
                rel="noopener noreferrer"
              >
                {videoType}
              </Hyperlink>
            )}
          </Stack>
        </div>
      </Collapsible.Body>
    </Collapsible.Advanced>
  );
};

export default VideoPreviewWidget;
