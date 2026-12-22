import React from 'react';

import XBlockEditorSlot from '@src/slots/XBlockEditorSlot';
import type { XBlockEditorSlotProps } from '@src/slots/XBlockEditorSlot';

import ErrorBoundary from './sharedComponents/ErrorBoundary';
import { PendingImagesProvider } from './sharedComponents/ImageUploadModal/PendingImagesContext';
import type { EditorComponent } from './EditorComponent';
import { EditorContextProvider } from './EditorContext';
import { useEditorReturn } from './useEditorReturn';

interface Props extends Partial<Omit<EditorComponent, 'extraProps'>> {
  /** Hints for the editor. The editor gets an empty record for none. */
  extraProps?: Record<string, any> | null;
  /** A usage key, or an empty string to create a new block of `blockType`. */
  blockId: string;
  blockType: string;
  courseId: string;
  children?: never;
}

type SlotWithoutCallbacks = Omit<XBlockEditorSlotProps, 'onCancel' | 'onSave'>;
type SlotWithSomeCallbacks = SlotWithoutCallbacks & Partial<Pick<XBlockEditorSlotProps, 'onCancel' | 'onSave'>>;

/**
 * Fills in the callbacks the caller left out: each goes back to where the editor was opened from
 * (`useEditorReturn()`), which needs the editor context, so this renders under the provider.
 */
const SlotWithDefaults: React.FC<SlotWithSomeCallbacks> = ({ onCancel, onSave, ...props }) => {
  const editorReturn = useEditorReturn();
  return <XBlockEditorSlot {...props} onCancel={onCancel ?? editorReturn} onSave={onSave ?? editorReturn} />;
};

/**
 * Opens a block's editor: the editor context, an error boundary and the images the editor uploads on Save, then the
 * editor slot, which shows the editor for `blockType`.
 *
 * `onCancel` is called when the author leaves without saving, `onSave` once the block is saved, with the save's
 * response body when there is one. Either can be left out: it then goes back to where the editor was opened from, the
 * block's unit page through the router, or else the return URL in a full page load.
 */
const EditorPage: React.FC<Props> = ({
  courseId,
  blockType,
  blockId,
  onCancel,
  onSave,
  extraProps,
}) => {
  const slotProps = {
    blockType,
    blockId,
    learningContextId: courseId,
    extraProps: extraProps ?? {},
  };
  return (
    <EditorContextProvider
      learningContextId={courseId}
      blockId={blockId}
      blockType={blockType}
    >
      <ErrorBoundary learningContextId={courseId}>
        <PendingImagesProvider>
          {onCancel && onSave
            ? <XBlockEditorSlot {...slotProps} onCancel={onCancel} onSave={onSave} />
            : <SlotWithDefaults {...slotProps} onCancel={onCancel} onSave={onSave} />}
        </PendingImagesProvider>
      </ErrorBoundary>
    </EditorContextProvider>
  );
};

export default EditorPage;
