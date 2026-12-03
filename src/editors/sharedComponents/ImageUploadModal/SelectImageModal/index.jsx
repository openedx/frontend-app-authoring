import PropTypes from 'prop-types';
import * as hooks from './hooks';
import { useImageGallery } from './useImageGallery';
import { acceptedImgKeys } from './utils';
import SelectionModal from '../../SelectionModal';
import messages from './messages';

const SelectImageModal = ({
  isOpen,
  close,
  setSelection,
  clearSelection,
  images,
}) => {
  const {
    isLoaded,
    isFetchError,
    isUploadError,
    isLibrary,
    imageCount,
    fetchNextPage,
    uploadImage,
  } = useImageGallery();
  const {
    galleryError,
    inputError,
    fileInput,
    galleryProps,
    searchSortProps,
    selectBtnProps,
  } = hooks.imgHooks({
    setSelection,
    clearSelection,
    images: images.current,
    imageCount,
    fetchNextPage,
    uploadImage,
  });

  const modalMessages = {
    confirmMsg: messages.nextButtonLabel,
    titleMsg: messages.titleLabel,
    uploadButtonMsg: messages.uploadButtonLabel,
    fetchError: messages.fetchImagesError,
    uploadError: messages.uploadImageError,
  };

  return (
    <SelectionModal
      {...{
        isOpen,
        close,
        galleryError,
        inputError,
        fileInput,
        galleryProps,
        searchSortProps,
        selectBtnProps,
        acceptedFiles: acceptedImgKeys,
        modalMessages,
        isLoaded,
        isFetchError,
        isUploadError,
        isLibrary,
      }}
    />
  );
};

SelectImageModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  close: PropTypes.func.isRequired,
  setSelection: PropTypes.func.isRequired,
  clearSelection: PropTypes.func.isRequired,
  images: PropTypes.shape({ current: PropTypes.arrayOf(PropTypes.shape({})) }).isRequired,
};

export default SelectImageModal;
