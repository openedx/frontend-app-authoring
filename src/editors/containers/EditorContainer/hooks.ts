import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import analyticsEvt from '@src/editors/data/constants/analyticsEvt';
import {
  useBatchUploadAssets,
  useBlockTitle,
  useCreateBlock,
  useReturnUrl,
  useSaveBlock,
} from '@src/editors/data/apiHooks';
import { useEditorContext } from '@src/editors/EditorContext';
import { usePendingImages } from '@src/editors/sharedComponents/ImageUploadModal/PendingImagesContext';
import { StrictDict } from '@src/editors/utils';
import * as appHooks from '@src/editors/hooks';

export const { navigateCallback, nullMethod } = appHooks;

export const state = StrictDict({
  // eslint-disable-next-line react-hooks/rules-of-hooks
  isCancelConfirmModalOpen: (val) => useState(val),
});

/** The data sent with the editor's analytics events. */
export const useEditorAnalytics = () => {
  const { blockId, blockType, learningContextId } = useEditorContext();
  return useMemo(() => ({ blockId, blockType, learningContextId }), [blockId, blockType, learningContextId]);
};

/**
 * A ref to the block title to save, as of the last commit. A save reads it when the request goes out rather than
 * taking the title from the render that made the save callback: the title header commits a pending edit on blur,
 * which `EditorContainer` triggers (and flushes) as Save starts, so that render can be one title behind.
 */
export const useLatestBlockTitle = () => {
  const title = useBlockTitle();
  const ref = useRef(title);
  useLayoutEffect(() => {
    ref.current = title;
  }, [title]);
  return ref;
};

/** Never fails: a failed mutation shows through its own `isError`. */
const ignoreFailure = () => undefined;

/**
 * The built-in save. `handleSave()` saves the block (or, while creating one, creates it, uploads the images picked
 * meanwhile, and saves it), then navigates the way `navigateCallback` does. It returns as soon as the request is out.
 *
 * `handleSave()` takes its content from `getContent`, or from the getter passed to it instead.
 *
 * `validateEntry` only gates saving an existing block: creating a block does not run it.
 *
 * Creating a block happens once per editor. The new block's id is kept, so if the upload or the save after it fails,
 * clicking Save again goes on with that block instead of creating another one. While that chain runs, `isCreating`
 * is true and further clicks are ignored.
 */
export const useBlockSave = ({
  getContent,
  validateEntry,
  returnFunction,
}: {
  getContent: Function;
  validateEntry?: Function | null;
  returnFunction?: (() => (result: any) => void) | null;
}) => {
  const { shouldCreateBlock } = useEditorContext();
  const analytics = useEditorAnalytics();
  const returnUrl = useReturnUrl();
  const latestTitle = useLatestBlockTitle();
  const { pendingImages } = usePendingImages();
  const saveBlock = useSaveBlock();
  const createBlock = useCreateBlock();
  const batchUploadAssets = useBatchUploadAssets();

  const returnToUnit = navigateCallback({
    destination: returnFunction ? '' : returnUrl,
    analyticsEvent: analyticsEvt.editorSaveClick,
    analytics,
    returnFunction,
  });

  // The id of the block this editor created, once it has.
  const createdBlockId = useRef<string | null>(null);
  // The ref is the guard (a double click lands both clicks before any re-render); the state is what renders.
  const isCreatingRef = useRef(false);
  const [isCreating, setIsCreating] = useState(false);
  const setCreating = (creating: boolean) => {
    isCreatingRef.current = creating;
    setIsCreating(creating);
  };

  const createAndSave = async (content: any) => {
    if (createdBlockId.current === null) {
      const newBlock = await createBlock.mutateAsync({ title: latestTitle.current });
      createdBlockId.current = newBlock.id;
    }
    const blockId = createdBlockId.current;
    const files = Object.values(pendingImages).map((image) => image.file);
    const savedContent = files.length
      ? await batchUploadAssets.mutateAsync({ blockId, files, content })
      : content;
    return saveBlock.mutateAsync({ content: savedContent, title: latestTitle.current, blockId });
  };

  const handleSave = (getContentToSave: Function = getContent) => {
    if (shouldCreateBlock && isCreatingRef.current) {
      return;
    }
    const content = getContentToSave();
    if (!content) {
      return;
    }
    if (shouldCreateBlock) {
      setCreating(true);
      createAndSave(content)
        .finally(() => setCreating(false))
        .then(returnToUnit, ignoreFailure);
      return;
    }
    if (validateEntry && !validateEntry()) {
      return;
    }
    saveBlock.mutateAsync({ content, title: latestTitle.current }).then(returnToUnit, ignoreFailure);
  };

  return {
    handleSave,
    isCreating,
    // Uploading the images picked while creating the block is part of saving it.
    saveFailed: saveBlock.isError || batchUploadAssets.isError,
    clearSaveFailed: () => {
      saveBlock.reset();
      batchUploadAssets.reset();
    },
    createFailed: createBlock.isError,
    createFailedError: createBlock.error,
    clearCreateFailed: createBlock.reset,
  };
};

export const cancelConfirmModalToggle = () => {
  const [isCancelConfirmOpen, setIsOpen] = state.isCancelConfirmModalOpen(false);
  return {
    isCancelConfirmOpen,
    openCancelConfirmModal: () => setIsOpen(true),
    closeCancelConfirmModal: () => setIsOpen(false),
  };
};

export const handleCancel = ({
  onClose = null,
  returnFunction = null,
}: {
  onClose?: (() => void) | null;
  returnFunction?: (() => (result: any) => void) | null;
}): (result?: any) => void => {
  if (onClose) {
    return onClose;
  }
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const returnUrl = useReturnUrl();
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const analytics = useEditorAnalytics();
  return navigateCallback({
    returnFunction,
    destination: returnFunction ? '' : returnUrl,
    analyticsEvent: analyticsEvt.editorCancelClick,
    analytics,
  });
};
