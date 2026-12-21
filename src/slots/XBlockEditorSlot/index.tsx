import { Slot } from '@openedx/frontend-base';

import AdvancedEditor from '@src/editors/AdvancedEditor';

import { xblockEditorRole, xblockEditorSlotId } from './slotId';
import type { XBlockEditorSlotProps, XBlockEditorWidgetOptions } from './types';
import { XBlockEditorSlotLayout } from './XBlockEditorSlotLayout';

export { xblockEditorRole, xblockEditorSlotId };
export type { XBlockEditorSlotProps, XBlockEditorWidgetOptions };
export { useXBlockEditors } from './useXBlockEditors';
export { XBlockEditorSlotLayout };

/**
 * A block's editor. Each editor is a widget whose role (`xblockEditorRole(blockType)`) says which block type it edits,
 * and the layout shows the one for `blockType`. If there is none, the default content shows the block in an iframe.
 * That only works for a block that already exists, so for a new block nothing shows. For a library block, the iframe
 * shows the block's own editor (its `studio_view`). For a course block it shows only the learner view, which is why
 * the unit page checks `useXBlockEditors()` before it opens the slot on a course block.
 *
 * Rendered inside the editor context by `EditorPage`, and by `VideoSelectorPage` for the video gallery. (The gallery
 * opens its upload step through `EditorPage`.) This module does not import the editors' code, which loads with each
 * widget.
 */
const XBlockEditorSlot = ({
  blockType,
  blockId,
  learningContextId,
  onCancel,
  onSave,
  extraProps,
}: XBlockEditorSlotProps) => (
  <Slot
    id={xblockEditorSlotId}
    layout={XBlockEditorSlotLayout}
    blockType={blockType}
    blockId={blockId}
    learningContextId={learningContextId}
    onCancel={onCancel}
    onSave={onSave}
    extraProps={extraProps}
  >
    {blockId ? <AdvancedEditor usageKey={blockId} onCancel={onCancel} onSave={onSave} /> : null}
  </Slot>
);

export default XBlockEditorSlot;
