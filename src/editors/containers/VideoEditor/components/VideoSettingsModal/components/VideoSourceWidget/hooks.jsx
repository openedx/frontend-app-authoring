import React from 'react';
import { parseYoutubeId } from '@src/editors/data/services/cms/api';

export const sourceHooks = ({
  updateField,
  checkTranscriptsForImport,
  previousVideoId,
  setAlert,
}) => ({
  updateVideoURL: (e, videoId) => {
    const videoUrl = e.target.value;
    updateField({ videoSource: videoUrl });

    const youTubeId = parseYoutubeId(videoUrl);
    if (youTubeId) {
      checkTranscriptsForImport({ videoId, youTubeId });
    }
  },
  updateVideoId: (e) => {
    const updatedVideoId = e.target.value;
    if (previousVideoId !== updatedVideoId && updatedVideoId) {
      setAlert();
    }
    updateField({ videoId: updatedVideoId });
  },
});

export const fallbackHooks = ({ fallbackVideos, updateField }) => ({
  addFallbackVideo: () => updateField({ fallbackVideos: [...fallbackVideos, ''] }),

  /**
   * Deletes the fallback video at the given index
   * @param {number} videoIndex - the index of the video URL to delete
   */
  deleteFallbackVideo: (videoIndex) => {
    const updatedFallbackVideos = fallbackVideos.toSpliced(videoIndex, 1);
    updateField({ fallbackVideos: updatedFallbackVideos });
  },
});

export const videoIdChangeAlert = () => {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [showVideoIdChangeAlert, setShowVideoIdChangeAlert] = React.useState(false);
  return {
    videoIdChangeAlert: {
      show: showVideoIdChangeAlert,
      set: () => setShowVideoIdChangeAlert(true),
      dismiss: () => setShowVideoIdChangeAlert(false),
    },
  };
};

export default {
  videoIdChangeAlert,
  sourceHooks,
  fallbackHooks,
};
