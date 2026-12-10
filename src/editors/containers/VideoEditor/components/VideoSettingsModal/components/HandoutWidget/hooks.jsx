import React from 'react';

export const parseHandoutName = ({ handout }) => {
  if (handout) {
    if (handout.startsWith('/static/')) {
      return handout.slice('/static/'.length).split(/[?#]/)[0];
    }
    return handout.slice(handout.lastIndexOf('@') + 1);
  }
  return 'None';
};

export const checkValidFileSize = ({
  file,
  onSizeFail,
}) => {
  // Check if the file size is greater than 20 MB, upload size limit
  if (file.size > 20000000) {
    onSizeFail();
    return false;
  }
  return true;
};

export const fileInput = ({ fileSizeError, uploadHandout }) => {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const ref = React.useRef();
  const click = () => ref.current.click();
  const addFile = (e) => {
    const file = e.target.files[0];
    if (
      file && checkValidFileSize({
        file,
        onSizeFail: () => {
          fileSizeError.set();
        },
      })
    ) {
      uploadHandout({ file });
    }
  };
  return {
    click,
    addFile,
    ref,
  };
};

export const fileSizeError = () => {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [showSizeError, setShowSizeError] = React.useState(false);
  return {
    fileSizeError: {
      show: showSizeError,
      set: () => setShowSizeError(true),
      dismiss: () => setShowSizeError(false),
    },
  };
};

export default {
  fileInput,
  fileSizeError,
  parseHandoutName,
  checkValidFileSize,
};
