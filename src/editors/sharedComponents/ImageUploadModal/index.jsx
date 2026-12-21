import React from 'react';
import PropTypes from 'prop-types';
import { getSiteConfig } from '@openedx/frontend-base';

import * as tinyMCEKeys from '../../data/constants/tinyMCE';
import ImageSettingsModal from './ImageSettingsModal';
import SelectImageModal from './SelectImageModal';
import { updateImageDimensions } from '../TinyMceWidget/hooks';

export const propsString = (props) => (
  Object.keys(props)
    .map((key) => `${key}="${String(props[key]).replace(/"/g, '&quot;')}"`)
    .join(' ')
);

export const imgProps = ({
  settings,
  selection,
  editorType,
  isLibrary,
}) => {
  const lmsBaseUrl = getSiteConfig().lmsBaseUrl;
  let url = selection?.externalUrl;
  if (url?.startsWith(lmsBaseUrl) && editorType !== 'expandable') {
    url = url.substring(lmsBaseUrl.length);
  }
  if (isLibrary) {
    const index = url.indexOf('static/');
    url = url.substring(index);
  }
  const { dimensions, altText, isDecorative, classList, ...imgAttrs } = settings;
  return {
    src: url,
    alt: isDecorative ? '' : altText,
    width: dimensions.width,
    height: dimensions.height,
    class: (classList ?? []).join(' '),
    ...imgAttrs,
  };
};

const imgTag = ({
  settings,
  selection,
  editorType,
  isLibrary,
}) => {
  const props = imgProps({
    settings,
    selection,
    editorType,
    isLibrary,
  });
  return `<img ${propsString(props)} />`;
};

export const saveToEditor = ({
  settings,
  selection,
  editorType,
  editorRef,
  isLibrary,
}) => {
  const newImgTag = imgTag({
    settings,
    selection,
    editorType,
    isLibrary,
  });

  editorRef.current.execCommand(
    tinyMCEKeys.commands.insertContent,
    false,
    newImgTag,
  );
};

export const updateImagesRef = ({
  images,
  selection,
  height,
  width,
  newImage,
}) => {
  const { result: mappedImages, foundMatch: imageAlreadyExists } = updateImageDimensions({
    images: images.current,
    url: selection.externalUrl,
    height,
    width,
  });
  // eslint-disable-next-line no-param-reassign
  images.current = imageAlreadyExists ? mappedImages : [...images.current, newImage];
};

export const updateReactState = ({
  settings,
  selection,
  setSelection,
  images,
}) => {
  const { height, width } = settings.dimensions;
  const newImage = {
    externalUrl: selection.externalUrl,
    altText: settings.altText,
    width,
    height,
  };

  updateImagesRef({
    images,
    selection,
    height,
    width,
    newImage,
  });

  setSelection(newImage);
};

export const hooks = {
  createSaveCallback: ({
    close,
    ...args
  }) =>
  (
    settings,
  ) => {
    saveToEditor({ settings, ...args });
    updateReactState({ settings, ...args });

    close();
    args.setSelection(null);
  },
  onClose: ({ clearSelection, close }) => () => {
    clearSelection();
    close();
  },
  imgTag,
  updateReactState,
  updateImagesRef,
  saveToEditor,
  imgProps,
  propsString,
};

const ImageUploadModal = ({
  // eslint-disable-next-line
  editorRef,
  isOpen,
  close,
  clearSelection,
  selection,
  setSelection,
  images,
  editorType,
  isLibrary,
}) => {
  if (selection && selection.externalUrl) {
    return (
      <ImageSettingsModal
        {...{
          isOpen,
          close: hooks.onClose({ clearSelection, close }),
          selection,
          images,
          saveToEditor: hooks.createSaveCallback({
            close,
            images,
            editorRef,
            editorType,
            selection,
            setSelection,
            clearSelection,
            isLibrary,
          }),
          returnToSelection: clearSelection,
        }}
      />
    );
  }
  return (
    <SelectImageModal
      {...{
        isOpen,
        close,
        setSelection,
        clearSelection,
        images,
      }}
    />
  );
};

ImageUploadModal.defaultProps = {
  editorRef: null,
  editorType: null,
  selection: null,
};
ImageUploadModal.propTypes = {
  clearSelection: PropTypes.func.isRequired,
  close: PropTypes.func.isRequired,
  editorRef: PropTypes.oneOfType([
    PropTypes.func,
    // eslint-disable-next-line react/forbid-prop-types
    PropTypes.shape({ current: PropTypes.any }),
  ]),
  isOpen: PropTypes.bool.isRequired,
  selection: PropTypes.shape({
    url: PropTypes.string,
    externalUrl: PropTypes.string,
    altText: PropTypes.bool,
  }),
  setSelection: PropTypes.func.isRequired,
  images: PropTypes.shape({}).isRequired,
  editorType: PropTypes.string,
  isLibrary: PropTypes.bool,
};

export const ImageUploadModalInternal = ImageUploadModal; // For testing only
export default ImageUploadModal;
