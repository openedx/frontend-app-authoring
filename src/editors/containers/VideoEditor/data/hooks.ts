import { useState } from 'react';

import { useEditorContext } from '@src/editors/EditorContext';
import { useCourseDetails, useEditorBlock, useStudioView, useVideos } from '@src/editors/data/apiHooks';

import { buildInitialVideoState, type CourseLicense, parseCourseLicense } from './loadVideo';
import type { VideoState } from './videoState';

const isSettled = (query: { isSuccess: boolean; isError: boolean; }) => query.isSuccess || query.isError;

/**
 * The state to seed the video editor with, or null while the data it is built from is still loading.
 *
 * This waits until everything it reads has settled (loaded or failed)
 * and builds the state once: the block and its studio view (unless creating a block), the course details (for the
 * course license), and the course videos when a video was picked in the gallery.
 *
 * Video features and the YouTube transcript check arrive later and are not needed to start: the widgets read the
 * features from `useVideoFeatures()`, and `VideoEditorProvider` runs the transcript check.
 */
export const useInitialVideoState = ({ selectedVideoId, selectedVideoUrl }: {
  selectedVideoId?: string | null;
  selectedVideoUrl?: string | null;
}): VideoState | null => {
  const { blockId, shouldCreateBlock } = useEditorContext();
  const block = useEditorBlock();
  const studioView = useStudioView();
  const courseDetails = useCourseDetails();
  const videos = useVideos();

  // Once built, the state is kept for as long as the same video is selected. A query that failed goes back to
  // loading when it is fetched again (when the window gets the focus back, for instance), and that must not take the
  // form away from under the user.
  const selection = `${selectedVideoId}|${selectedVideoUrl}`;
  const [built, setBuilt] = useState<{ selection: string; state: VideoState; } | null>(null);
  if (built?.selection === selection) {
    return built.state;
  }

  if (!shouldCreateBlock && !(isSettled(block) && isSettled(studioView))) {
    return null;
  }
  if (!isSettled(courseDetails)) {
    return null;
  }
  if (selectedVideoId != null && !isSettled(videos)) {
    return null;
  }
  const state = buildInitialVideoState({
    block: block.data,
    studioView: studioView.data,
    videos: videos.data,
    blockId,
    selectedVideoId,
    selectedVideoUrl,
  });
  setBuilt({ selection, state });
  return state;
};

/** The course's default license, which applies when the video sets none. Null type for libraries. */
export const useCourseLicense = (): CourseLicense => {
  const { data } = useCourseDetails();
  return parseCourseLicense(data?.license);
};
