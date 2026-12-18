import React from 'react';
import PropTypes from 'prop-types';
import VideoGallery from './containers/VideoGallery';

const VideoSelector = ({
  returnFunction,
  onCancel,
}) => <VideoGallery returnFunction={returnFunction} onCancel={onCancel} />;

VideoSelector.propTypes = {
  returnFunction: PropTypes.func,
  onCancel: PropTypes.func,
};

export default VideoSelector;
