import React from 'react';

import { useEditorContext } from '@src/editors/EditorContext';
import * as textEditorHooks from '../../hooks';
import { useDisplayTitle } from './displayTitle';

export const { navigateCallback } = textEditorHooks;
export { useDisplayTitle };

export const hooks = {
  isEditing: () => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const [isEditing, setIsEditing] = React.useState(false);
    return {
      isEditing,
      startEditing: () => setIsEditing(true),
      stopEditing: () => setIsEditing(false),
    };
  },

  localTitle: ({ stopEditing }) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const title = useDisplayTitle();
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const { setEditedTitle } = useEditorContext();
    // The header only mounts once the block has loaded, so there is a title to start from by then.
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const [localTitle, setLocalTitle] = React.useState(/** @type {string} */ (title));
    return {
      updateTitle: (e) => {
        if (localTitle.length <= 0) {
          setLocalTitle(title);
          stopEditing();
        } else if (!e.currentTarget.contains(e.relatedTarget)) {
          setEditedTitle(localTitle);
          stopEditing();
        }
      },
      handleChange: (e) => setLocalTitle(e.target.value),
      cancelEdit: () => {
        setLocalTitle(title);
        stopEditing();
      },
      localTitle,
    };
  },
};

export const localTitleHooks = () => {
  const { isEditing, startEditing, stopEditing } = hooks.isEditing();
  const {
    localTitle,
    handleChange,
    updateTitle,
    cancelEdit,
  } = hooks.localTitle({ stopEditing });
  return {
    isEditing,
    startEditing,
    stopEditing,
    cancelEdit,
    localTitle,
    updateTitle,
    handleChange,

    inputRef: React.createRef(),
  };
};
