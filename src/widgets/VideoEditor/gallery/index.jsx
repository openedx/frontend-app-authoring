import React, { useCallback, useEffect, useMemo } from 'react';
import PropTypes from 'prop-types';
import { useIntl } from '@openedx/frontend-base';
import {
  Image,
  useToggle,
  StandardModal,
} from '@openedx/paragon';
import { useSearchParams } from 'react-router-dom';
import { useVideos } from '@src/editors/data/apiHooks';
import EditorPage from '@src/editors/EditorPage';
import { useEditorContext } from '@src/editors/EditorContext';
import SelectionModal from '@src/editors/sharedComponents/SelectionModal';
import { useXBlockEditors } from '@src/slots/XBlockEditorSlot/useXBlockEditors';
import videoThumbnail from '../assets/videoThumbnail.svg';
import VideoEditor from '../editor';
import { useEditorReturn } from '@src/editors/useEditorReturn';
import * as hooks from './hooks';
import { acceptedImgKeys } from './utils';
import messages from './messages';

// The pseudo block type of the upload step, which the gallery opens in the editor slot.
const uploadBlockType = 'video_upload';

const VideoGallery = ({ onSave, onCancel }) => {
  const intl = useIntl();
  const { learningContextId, blockId } = useEditorContext();
  // Without an editor for the upload step, the gallery offers no upload: the slot would show the block's own editor.
  const canUpload = useXBlockEditors().hasBuiltInEditor(uploadBlockType);
  const videosQuery = useVideos();
  const rawVideos = videosQuery.data ?? [];
  const isLoaded = videosQuery.isSuccess || videosQuery.isError;
  const isFetchError = videosQuery.isError;
  // Set by the upload modal: true once registering an upload with the course fails, false when the next one starts.
  const [isUploadError, setIsUploadError] = React.useState(false);
  const videos = hooks.buildVideos({ rawVideos });
  const [isVideoUploadModalOpen, showVideoUploadModal, closeVideoUploadModal] = useToggle();
  const [isVideoEditorModalOpen, showVideoEditorModal, closeVideoEditorModal] = useToggle();
  const setSearchParams = useSearchParams()[1];

  useEffect(() => {
    // If no videos exists opens to the video upload modal
    if (isLoaded && videos.length === 0 && canUpload) {
      showVideoUploadModal();
    }
  }, [isLoaded]);

  const onVideoUpload = useCallback((videoUrl) => {
    closeVideoUploadModal();
    showVideoEditorModal();
    setSearchParams({ selectedVideoUrl: videoUrl });
  }, [closeVideoUploadModal, showVideoEditorModal, setSearchParams]);

  // What the upload editor calls in place of its own ways out, in the slot's `extraProps`.
  const uploadExtraProps = useMemo(() => ({
    onUpload: onVideoUpload,
    onClose: closeVideoUploadModal,
    onUploadError: setIsUploadError,
  }), [onVideoUpload, closeVideoUploadModal]);

  const uploadHandler = useCallback(() => {
    showVideoUploadModal();
  });

  const {
    galleryError,
    inputError,
    fileInput,
    galleryProps,
    searchSortProps,
    selectBtnProps,
  } = hooks.useVideoProps({ videos, uploadHandler, onSave });
  const handleCancel = hooks.useCancelHandler();
  // Where the video editor opened from the gallery goes once saved, when whoever opened the gallery did not say.
  const editorReturn = useEditorReturn();

  const modalMessages = {
    confirmMsg: messages.selectVideoButtonlabel,
    titleMsg: messages.titleLabel,
    uploadButtonMsg: messages.uploadButtonLabel,
    fetchError: messages.fetchVideosError,
    uploadError: messages.uploadVideoError,
  };

  const thumbnailFallback = (
    <Image
      thumbnail
      className="px-6 py-4.5 h-100"
      src={videoThumbnail}
    />
  );

  return (
    <div style={isLoaded ? { backgroundColor: '#E9E6E4' } : {}}>
      <SelectionModal
        {...{
          isOpen: true,
          close: onCancel || handleCancel,
          size: 'xl',
          isFullscreenScroll: false,
          galleryError,
          inputError,
          fileInput,
          galleryProps: {
            ...galleryProps,
            thumbnailFallback,
          },
          searchSortProps,
          selectBtnProps,
          acceptedFiles: acceptedImgKeys,
          modalMessages,
          isLoaded,
          isUploadError,
          isFetchError,
          canUpload,
        }}
      />
      {canUpload && (
        <StandardModal
          title={intl.formatMessage(messages.videoUploadModalTitle)}
          isOpen={isVideoUploadModalOpen}
          onClose={closeVideoUploadModal}
          isOverflowVisible={false}
          size="xl"
          hasCloseButton={false}
        >
          <div className="editor-page">
            <EditorPage
              courseId={learningContextId}
              blockType={uploadBlockType}
              blockId={blockId}
              onCancel={closeVideoUploadModal}
              onSave={closeVideoUploadModal}
              extraProps={uploadExtraProps}
            />
          </div>
        </StandardModal>
      )}
      {isVideoEditorModalOpen && (
        <VideoEditor
          onCancel={closeVideoEditorModal}
          onSave={onSave ?? editorReturn}
        />
      )}
    </div>
  );
};

VideoGallery.propTypes = {
  onCancel: PropTypes.func,
  /** Called when a video is picked, or saved in the video editor opened from here. */
  onSave: PropTypes.func,
};

export default VideoGallery;
