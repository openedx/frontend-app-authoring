import { lazy, type ReactNode, Suspense } from 'react';
import { type App, type SlotOperation, WidgetOperationTypes } from '@openedx/frontend-base';

import { xblockEditorRole, xblockEditorSlotId } from '@src/slots/XBlockEditorSlot/slotId';
import type { XBlockEditorSlotProps, XBlockEditorWidgetOptions } from '@src/slots/XBlockEditorSlot/types';

import EditorLoading from './EditorLoading';

export interface XBlockEditorAppOptions {
  appId: string;
  widgetId: string;
  /** The block type the editor edits: the widget gets its role, `xblockEditorRole(blockType)`. */
  blockType: string;
  /** Whether the block must exist before the editor opens: the widget's option of the same name. */
  needsExistingBlock?: boolean;
  /**
   * Whether the editor is a modal of its own, as Authoring's editors are. While its code loads, a modal with a
   * spinner then holds its place, so the page under it cannot be used meanwhile. False for an editor that shows in the
   * page, or in a modal its host provides: it gets only the spinner. Defaults to true.
   */
  modal?: boolean;
  /**
   * Loads the editor's code: a dynamic `import()` of a module whose default export is the editor, a function
   * component. The editor gets the slot's props (`XBlockEditorSlotProps`), and may declare only some of them. (A
   * function type, as `ComponentType<XBlockEditorSlotProps>` would refuse an `FC` that declares fewer, over its
   * `propTypes`.)
   */
  load: () => Promise<{ default: (props: XBlockEditorSlotProps) => ReactNode; }>;
}

/**
 * An app that adds a block editor to the editor slot, with the role that says which block type it edits, and, when the
 * block must exist first, the widget options that say so. Authoring's own editors are such apps, and so can an editor
 * of another package be.
 *
 * Every site loads these apps, so the editor's code loads only when the editor first shows: the editor is a `lazy()`
 * component, in a chunk of its own, with a spinner meanwhile (see `modal`). It gets the slot's props.
 */
export const xblockEditorApp = ({
  appId,
  widgetId,
  blockType,
  needsExistingBlock = false,
  modal = true,
  load,
}: XBlockEditorAppOptions): App => {
  const Editor = lazy(load);
  const XBlockEditor = ({
    blockType: editedBlockType,
    blockId,
    learningContextId,
    onCancel,
    onSave,
    extraProps,
  }: XBlockEditorSlotProps) => (
    <Suspense fallback={<EditorLoading modal={modal} onCancel={onCancel} />}>
      <Editor
        blockType={editedBlockType}
        blockId={blockId}
        learningContextId={learningContextId}
        onCancel={onCancel}
        onSave={onSave}
        extraProps={extraProps}
      />
    </Suspense>
  );
  const slots: SlotOperation[] = [{
    slotId: xblockEditorSlotId,
    id: widgetId,
    role: xblockEditorRole(blockType),
    op: WidgetOperationTypes.APPEND,
    component: XBlockEditor,
  }];
  if (needsExistingBlock) {
    const options: XBlockEditorWidgetOptions = { needsExistingBlock };
    slots.push({
      slotId: xblockEditorSlotId,
      op: WidgetOperationTypes.OPTIONS,
      relatedId: widgetId,
      options: { ...options },
    });
  }
  return { appId, slots };
};
