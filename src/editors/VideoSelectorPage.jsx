import React from 'react';
import PropTypes from 'prop-types';
import ErrorBoundary from './sharedComponents/ErrorBoundary';
import VideoSelector from './VideoSelector';
import { EditorContextProvider } from './EditorContext';

const VideoSelectorPage = ({
  blockId,
  courseId,
  lmsEndpointUrl,
  studioEndpointUrl,
  returnFunction,
  onCancel,
}) => (
  <EditorContextProvider
    learningContextId={courseId}
    blockId={blockId}
    blockType="video"
    studioEndpointUrl={studioEndpointUrl}
    lmsEndpointUrl={lmsEndpointUrl}
  >
    <ErrorBoundary
      {...{
        learningContextId: courseId,
        studioEndpointUrl,
      }}
    >
      <VideoSelector returnFunction={returnFunction} onCancel={onCancel} />
    </ErrorBoundary>
  </EditorContextProvider>
);

VideoSelectorPage.defaultProps = {
  blockId: null,
  courseId: null,
  lmsEndpointUrl: null,
  studioEndpointUrl: null,
};

VideoSelectorPage.propTypes = {
  blockId: PropTypes.string,
  courseId: PropTypes.string,
  lmsEndpointUrl: PropTypes.string,
  studioEndpointUrl: PropTypes.string,
  returnFunction: PropTypes.func,
  onCancel: PropTypes.func,
};

export default VideoSelectorPage;
