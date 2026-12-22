/** The props every widget in the editor slot receives. */
export interface XBlockEditorSlotProps {
  /** The type of the block to edit: `html`, `problem`, ... */
  blockType: string;
  /** The block's usage key, or `''` to create a block of `blockType` on Save. */
  blockId: string;
  /** The key of the course or library the block is in. */
  learningContextId: string;
  /** Called when the author leaves without saving, after any unsaved-changes prompt. */
  onCancel: () => void;
  /** Called once the block is saved, with the save's response body when the editor has one. */
  onSave: (result?: unknown) => void;
  /** Hints from whoever opened the editor, such as the problem editor's `problemType`. Empty when there are none. */
  extraProps: Record<string, any>;
}

/** The options of an editor widget, set with a widget options operation on its ID. */
export interface XBlockEditorWidgetOptions {
  /**
   * Whether the block must exist before the editor opens: an editor that saves through the block's own handlers
   * cannot create it on Save. Defaults to false.
   */
  needsExistingBlock?: boolean;
}
