import React from 'react';
import { useIntl } from '@openedx/frontend-base';
import { Spinner } from '@openedx/paragon';

import type { EditorComponent } from '@src/editors/EditorComponent';

import './index.scss';
import messages from './messages';
import { VideoUploader } from './VideoUploader';

/** What whoever opens the uploader in the editor slot may pass in the slot's `extraProps`, as the video gallery does. */
interface UploadExtraProps {
  /** Called with the video's ID or URL, in place of opening the video editor on it. */
  onUpload?: (video: string, learningContextId: string, blockId: string) => void;
  /** Closes the uploader where it is shown, in place of `onCancel`. */
  onClose?: () => void;
  /** Called with true when registering an upload with the course fails, and with false when an upload starts. */
  onUploadError?: (isError: boolean) => void;
}

interface Props {
  /** The editor slot's way out. Without it or `extraProps.onClose`, the close button goes back. */
  onCancel?: EditorComponent['onCancel'];
  extraProps?: UploadExtraProps;
}

const VideoUploadEditor = ({ onCancel, extraProps }: Props) => {
  const { onUpload, onClose, onUploadError } = extraProps ?? {};
  const [loading, setLoading] = React.useState(false);
  const intl = useIntl();

  return (!loading) ?
    (
      <div className="d-flex marked-area flex-column p-3">
        <VideoUploader
          onUpload={onUpload}
          onClose={onClose || onCancel}
          setLoading={setLoading}
          onUploadError={onUploadError}
        />
      </div>
    ) :
    (
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <Spinner
          animation="border"
          className="m-3"
          screenReaderText={intl.formatMessage(messages.spinnerScreenReaderText)}
        />
      </div>
    );
};

export default VideoUploadEditor;
