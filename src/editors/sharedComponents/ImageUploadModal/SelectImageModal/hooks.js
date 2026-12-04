import React from 'react';

import { sortFunctions, sortKeys, sortMessages } from './utils';
import messages from './messages';

export const searchAndSortHooks = () => {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [searchString, setSearchString] = React.useState('');
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [sortBy, setSortBy] = React.useState(sortKeys.dateNewest);
  return {
    searchString,
    onSearchChange: (e) => setSearchString(e.target.value),
    clearSearchString: () => setSearchString(''),
    sortBy,
    onSortClick: (key) => () => setSortBy(key),
    sortKeys,
    sortMessages,
  };
};

export const filteredList = ({ searchString, imageList }) => (
  imageList.filter(({ displayName }) => displayName?.toLowerCase().includes(searchString?.toLowerCase()))
);

export const displayList = ({ sortBy, searchString, images }) => (
  filteredList({
    searchString,
    imageList: images,
  }).sort(sortFunctions[sortBy in sortKeys ? sortKeys[sortBy] : sortKeys.dateNewest])
);

export const imgListHooks = ({
  searchSortProps,
  setSelection,
  images,
  imageCount,
  fetchNextPage,
}) => {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [highlighted, setHighlighted] = React.useState(null);
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [showSelectImageError, setShowSelectImageError] = React.useState(false);
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [showSizeError, setShowSizeError] = React.useState(false);
  const list = displayList({ ...searchSortProps, images });

  return {
    galleryError: {
      show: showSelectImageError,
      set: () => setShowSelectImageError(true),
      dismiss: () => setShowSelectImageError(false),
      message: messages.selectImageError,
    },
    inputError: {
      show: showSizeError,
      set: () => setShowSizeError(true),
      dismiss: () => setShowSizeError(false),
      message: messages.fileSizeError,
    },
    images,
    galleryProps: {
      galleryIsEmpty: Object.keys(images).length === 0,
      searchIsEmpty: list.length === 0,
      displayList: list,
      highlighted,
      onHighlightChange: (e) => setHighlighted(e.target.value),
      emptyGalleryLabel: messages.emptyGalleryLabel,
      allowLazyLoad: true,
      fetchNextPage,
      assetCount: imageCount,
    },
    // highlight by id
    selectBtnProps: {
      onClick: () => {
        if (highlighted) {
          const highlightedImage = images.find(image => image.id === highlighted);
          setSelection(highlightedImage);
        } else {
          setShowSelectImageError(true);
        }
      },
    },
  };
};

export const checkValidFileSize = ({
  selectedFile,
  clearSelection,
  onSizeFail,
}) => {
  // Check if the file size is greater than 10 MB, upload size limit
  if (selectedFile.size > 10000000) {
    clearSelection();
    onSizeFail();
    return false;
  }
  return true;
};

export const fileInputHooks = ({
  setSelection,
  clearSelection,
  imgList,
  uploadImage,
}) => {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const ref = React.useRef();
  const click = () => ref.current.click();
  const addFile = (e) => {
    const selectedFile = e.target.files[0];
    if (
      selectedFile && checkValidFileSize({
        selectedFile,
        clearSelection,
        onSizeFail: () => {
          imgList.inputError.set();
        },
      })
    ) {
      uploadImage({
        file: selectedFile,
        setSelection,
      });
    }
  };

  return {
    click,
    addFile,
    ref,
  };
};

export const imgHooks = ({
  setSelection,
  clearSelection,
  images,
  imageCount,
  fetchNextPage,
  uploadImage,
}) => {
  const searchSortProps = searchAndSortHooks();
  const imgList = imgListHooks({
    setSelection,
    searchSortProps,
    images,
    imageCount,
    fetchNextPage,
  });
  const fileInput = fileInputHooks({
    setSelection,
    clearSelection,
    imgList,
    uploadImage,
  });
  const {
    galleryError,
    galleryProps,
    inputError,
    selectBtnProps,
  } = imgList;

  return {
    galleryError,
    inputError,
    fileInput,
    galleryProps,
    searchSortProps,
    selectBtnProps,
  };
};
