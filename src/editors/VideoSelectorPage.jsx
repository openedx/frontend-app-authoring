import React from 'react';
import PropTypes from 'prop-types';

import XBlockEditorSlot from '@src/slots/XBlockEditorSlot';
import { useXBlockEditors } from '@src/slots/XBlockEditorSlot/useXBlockEditors';

import ErrorBoundary from './sharedComponents/ErrorBoundary';
import { EditorContextProvider } from './EditorContext';
import { useEditorReturn } from './useEditorReturn';

const galleryBlockType = 'video_gallery';

/**
 * The editor slot, for the gallery. The gallery takes `onSave` and `onCancel` as they are: without them, on the
 * standalone route, it opens the video editor on the video picked, or goes back where it came from. When no app
 * provides a gallery, the slot shows the block's own editor instead, which needs both: it then gets the way back for
 * those left out, as `EditorPage` gives an editor.
 */
const GallerySlot = ({
  blockId,
  courseId,
  onSave,
  onCancel,
}) => {
  const { hasBuiltInEditor } = useXBlockEditors();
  const editorReturn = useEditorReturn();
  const hasGallery = hasBuiltInEditor(galleryBlockType);
  return (
    <XBlockEditorSlot
      blockType={galleryBlockType}
      blockId={blockId}
      learningContextId={courseId}
      onCancel={hasGallery ? onCancel : (onCancel ?? editorReturn)}
      onSave={hasGallery ? onSave : (onSave ?? editorReturn)}
      extraProps={{}}
    />
  );
};

/**
 * The course's video gallery, to pick the video of a `video` block: the widget an app provides for the `video_gallery`
 * pseudo block type in the editor slot, in the editor context of the `video` block. The gallery's code loads the first
 * time it shows: the unit page renders this page, and should not load the video editor up front.
 */
const VideoSelectorPage = ({
  blockId,
  courseId,
  onSave,
  onCancel,
}) => (
  <EditorContextProvider
    learningContextId={courseId}
    blockId={blockId}
    blockType="video"
  >
    <ErrorBoundary learningContextId={courseId}>
      <GallerySlot blockId={blockId} courseId={courseId} onSave={onSave} onCancel={onCancel} />
    </ErrorBoundary>
  </EditorContextProvider>
);

const propTypes = {
  blockId: PropTypes.string.isRequired,
  courseId: PropTypes.string,
  onSave: PropTypes.func,
  onCancel: PropTypes.func,
};

GallerySlot.propTypes = propTypes;

VideoSelectorPage.defaultProps = {
  courseId: null,
};

VideoSelectorPage.propTypes = propTypes;

export default VideoSelectorPage;
