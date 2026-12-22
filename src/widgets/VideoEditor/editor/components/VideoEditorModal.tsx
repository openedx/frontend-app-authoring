import React from 'react';
import { useWaffleFlags } from '@src/data/apiHooks';
import { useEditorContext } from '@src/editors/EditorContext';
import { useNavigateTo } from '@src/editors/hooks';
import VideoSettingsModal from './VideoSettingsModal';

interface Props {
  onReturn?: () => void;
  isLibrary: boolean;
  onCancel?: (() => void) | null;
}

export const hooks = {
  /** Opens the course's video gallery for this block, on its page of its own. */
  useReturnToGallery: () => {
    const { learningContextId, blockId } = useEditorContext();
    const navigateTo = useNavigateTo();
    return () => navigateTo(`/course/${learningContextId}/editor/course-videos/${blockId}`);
  },
};

const VideoEditorModal: React.FC<Props> = ({
  isLibrary,
  onCancel,
  onReturn,
}) => {
  const returnToGallery = hooks.useReturnToGallery();
  const onSettingsReturn = onReturn || returnToGallery;
  const { useNewVideoUploadsPage } = useWaffleFlags();

  return (
    <VideoSettingsModal
      {...{
        onReturn: onSettingsReturn,
        isLibrary,
        onCancel,
        useNewVideoUploadsPage,
      }}
    />
  );
};

export default VideoEditorModal;
