import React from 'react';
import { useLocation } from 'react-router-dom';
import {
  Spinner,
} from '@openedx/paragon';
import { useIntl } from '@edx/frontend-platform/i18n';

import { useEditorContext } from '@src/editors/EditorContext';
import { EditorComponent } from '@src/editors/EditorComponent';
import EditorContainer from '@src/editors/containers/EditorContainer';
import VideoEditorModal from './components/VideoEditorModal';
import { useInitialVideoState } from './data/hooks';
import type { VideoState } from './data/videoState';
import { ErrorContext, errorsHook, fetchVideoContent } from './hooks';
import { VideoEditorProvider } from './VideoEditorContext';
import messages from './messages';

const VideoEditor: React.FC<EditorComponent> = ({
  onClose,
  returnFunction,
}) => {
  const intl = useIntl();
  const { isLibrary } = useEditorContext();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const selectedVideoId = searchParams.get('selectedVideoId');
  const selectedVideoUrl = searchParams.get('selectedVideoUrl');
  const initialState = useInitialVideoState({ selectedVideoId, selectedVideoUrl });
  // Kept up to date by VideoEditorProvider, so that the content to save can be built when Save is clicked.
  const stateRef = React.useRef<VideoState | null>(null);
  const {
    error,
    validateEntry,
  } = errorsHook();
  return (
    <ErrorContext.Provider value={error}>
      <EditorContainer
        getContent={fetchVideoContent(stateRef)}
        isDirty={/* istanbul ignore next */ () => true}
        onClose={onClose}
        returnFunction={returnFunction}
        validateEntry={validateEntry}
      >
        {initialState ?
          (
            // A different video picked in the gallery starts the form over.
            <VideoEditorProvider
              key={`${selectedVideoId}|${selectedVideoUrl}`}
              initialState={initialState}
              stateRef={stateRef}
            >
              <div className="video-editor">
                <VideoEditorModal {...{ isLibrary, onClose, returnFunction }} />
              </div>
            </VideoEditorProvider>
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
          )}
      </EditorContainer>
    </ErrorContext.Provider>
  );
};

export default VideoEditor;
