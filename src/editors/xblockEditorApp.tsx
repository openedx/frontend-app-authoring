import { lazy, type ReactNode, Suspense } from 'react';
import { type App, type SlotOperation, WidgetOperationTypes } from '@openedx/frontend-base';

import { xblockEditorRole, xblockEditorSlotId } from '@src/slots/XBlockEditorSlot/slotId';
import type { XBlockEditorSlotProps, XBlockEditorWidgetOptions } from '@src/slots/XBlockEditorSlot/types';

import EditorLoading from './EditorLoading';

export interface XBlockEditorAppOptions {
  appId: string;
  widgetId: string;
  /** The block type the editor edits. The widget's role is `xblockEditorRole(blockType)`. */
  blockType: string;
  /** Whether the block must exist before the editor opens. Sets the widget option of the same name. */
  needsExistingBlock?: boolean;
  /**
   * Whether the editor is a modal of its own, as Authoring's editors are. If so, a modal with a spinner holds its
   * place while its code loads, so the page under it cannot be used meanwhile. Set it to false for an editor that
   * shows in the page, or in a modal its host provides: it gets only the spinner. Defaults to true.
   */
  modal?: boolean;
  /**
   * Loads the editor's code: a dynamic `import()` of a module whose default export is the editor, a function
   * component. The editor gets the slot's props (`XBlockEditorSlotProps`), and may declare only some of them. This is
   * a function type because `ComponentType<XBlockEditorSlotProps>` would reject an `FC` that declares fewer props,
   * due to its `propTypes`.
   */
  load: () => Promise<{ default: (props: XBlockEditorSlotProps) => ReactNode; }>;
}

/**
 * Makes an app that adds one block editor to the editor slot. The widget's role says which block type it edits. When
 * the block must exist first, a widget option says so. Authoring's own editors are built this way, and another
 * package's editor can be too.
 *
 * Every site loads these apps, so the editor's code loads only when the editor first shows. The editor is a `lazy()`
 * component in a chunk of its own, with a spinner while it loads (see `modal`). It gets the slot's props.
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
