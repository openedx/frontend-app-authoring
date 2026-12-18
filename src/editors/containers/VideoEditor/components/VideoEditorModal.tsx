import React from 'react';
import { useWaffleFlags } from '@src/data/apiHooks';
import { useEditorContext } from '@src/editors/EditorContext';
import * as appHooks from '@src/editors/hooks';
import VideoSettingsModal from './VideoSettingsModal';

interface Props {
  onReturn?: () => void;
  isLibrary: boolean;
  onClose?: (() => void) | null;
}

export const {
  navigateTo,
} = appHooks;

export const hooks = {
  useReturnToGallery: () => {
    const { learningContextId, blockId } = useEditorContext();
    return () => (appHooks.navigateTo(`/course/${learningContextId}/editor/course-videos/${blockId}`));
  },
};

const VideoEditorModal: React.FC<Props> = ({
  isLibrary,
  onClose,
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
        onClose,
        useNewVideoUploadsPage,
      }}
    />
  );
};

export default VideoEditorModal;
