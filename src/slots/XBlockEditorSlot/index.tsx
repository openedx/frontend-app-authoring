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
 * A block's editor. Each editor is a widget whose role (`xblockEditorRole(blockType)`) says which block type it edits;
 * the layout shows the one for `blockType`. Without one, the default content is the block in an iframe, which needs
 * the block to exist: for a block yet to be created, there is nothing to show. For a library block that is the block's
 * own editor (its `studio_view`); for a course block, only its learner view, so the unit page asks `useXBlockEditors()`
 * before it opens the slot on one.
 *
 * Rendered by `EditorPage`, and for the video gallery by `VideoSelectorPage`, inside the editor context. (The gallery
 * opens its upload step through `EditorPage`.) Kept free of the editors' code, which loads with each widget.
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
