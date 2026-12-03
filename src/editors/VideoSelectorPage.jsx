import React from 'react';
import PropTypes from 'prop-types';
import ErrorBoundary from './sharedComponents/ErrorBoundary';
import VideoSelector from './VideoSelector';
import { EditorContextProvider } from './EditorContext';

const VideoSelectorPage = ({
  blockId,
  courseId,
  returnFunction,
  onCancel,
}) => (
  <EditorContextProvider
    learningContextId={courseId}
    blockId={blockId}
    blockType="video"
  >
    <ErrorBoundary learningContextId={courseId}>
      <VideoSelector returnFunction={returnFunction} onCancel={onCancel} />
    </ErrorBoundary>
  </EditorContextProvider>
);

VideoSelectorPage.defaultProps = {
  courseId: null,
};

VideoSelectorPage.propTypes = {
  blockId: PropTypes.string.isRequired,
  courseId: PropTypes.string,
  returnFunction: PropTypes.func,
  onCancel: PropTypes.func,
};

export default VideoSelectorPage;
