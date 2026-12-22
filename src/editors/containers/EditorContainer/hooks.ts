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
  useSaveBlock,
} from '@src/editors/data/apiHooks';
import { useEditorContext } from '@src/editors/EditorContext';
import { usePendingImages } from '@src/editors/sharedComponents/ImageUploadModal/PendingImagesContext';
import { StrictDict } from '@src/editors/utils';
import * as appHooks from '@src/editors/hooks';

export const { nullMethod } = appHooks;

export const state = StrictDict({
  // eslint-disable-next-line react-hooks/rules-of-hooks
  isCancelConfirmModalOpen: (val) => useState(val),
});

/** The data sent with the editor's analytics events. */
export const useEditorAnalytics = () => {
  const { blockId, blockType, learningContextId } = useEditorContext();
  return useMemo(() => ({ blockId, blockType, learningContextId }), [blockId, blockType, learningContextId]);
};

/** Sends the editor's save event: once the block is saved, before the host is told. */
export const useSendSaveEvent = () => {
  const analytics = useEditorAnalytics();
  return () => appHooks.sendEditorEvent(analyticsEvt.editorSaveClick, analytics);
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
 * meanwhile, and saves it), then sends the save event and calls `onSave` with the response body. It returns as soon as
 * the request is out.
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
  onSave,
}: {
  getContent: Function;
  validateEntry?: Function | null;
  onSave: (result?: unknown) => void;
}) => {
  const { shouldCreateBlock } = useEditorContext();
  const sendSaveEvent = useSendSaveEvent();
  const latestTitle = useLatestBlockTitle();
  const { pendingImages } = usePendingImages();
  const saveBlock = useSaveBlock();
  const createBlock = useCreateBlock();
  const batchUploadAssets = useBatchUploadAssets();

  const saved = (response: unknown) => {
    sendSaveEvent();
    onSave(response);
  };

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

  const handleSave = () => {
    if (shouldCreateBlock && isCreatingRef.current) {
      return;
    }
    const content = getContent();
    if (!content) {
      return;
    }
    if (shouldCreateBlock) {
      setCreating(true);
      createAndSave(content)
        .finally(() => setCreating(false))
        .then(saved, ignoreFailure);
      return;
    }
    if (validateEntry && !validateEntry()) {
      return;
    }
    saveBlock.mutateAsync({ content, title: latestTitle.current }).then(saved, ignoreFailure);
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

/** Leaving the editor without saving: sends the cancel event, then calls `onCancel`. */
export const useHandleCancel = (onCancel: () => void): () => void => {
  const analytics = useEditorAnalytics();
  return () => {
    appHooks.sendEditorEvent(analyticsEvt.editorCancelClick, analytics);
    onCancel();
  };
};
