import React from 'react';
import PropTypes from 'prop-types';

import XBlockEditorSlot from '@src/slots/XBlockEditorSlot';
import { useXBlockEditors } from '@src/slots/XBlockEditorSlot/useXBlockEditors';

import ErrorBoundary from './sharedComponents/ErrorBoundary';
import { EditorContextProvider } from './EditorContext';
import { useEditorReturn } from './useEditorReturn';

const galleryBlockType = 'video_gallery';

/**
 * The editor slot, showing the gallery. A gallery gets `onSave` and `onCancel` exactly as given. Without them, as on
 * the standalone route, the gallery opens the video editor on the picked video, or goes back where it came from. When
 * no app provides a gallery, the slot shows the block's own editor instead. That editor needs both callbacks, so any
 * left out are replaced with the way back, as `EditorPage` does.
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
 * The course's video gallery, for picking the video of a `video` block. It shows the widget an app provides in the
 * editor slot for `video_gallery`, a block type that exists only in this frontend, not in the backend. The gallery
 * renders inside the editor context of the `video` block. Its code loads the first time it shows, because the unit
 * page renders this page and should not load the video editor up front.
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
