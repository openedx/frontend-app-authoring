/**
 * The props every block editor takes from its host (`EditorPage`). An editor never closes itself. It calls `onCancel`
 * or `onSave`, and whoever opened it decides what happens next.
 */
export interface EditorComponent {
  /** The author left without saving, after any unsaved-changes prompt. */
  onCancel: () => void;
  /** The block was saved. `result` is the save's response body, when the editor has one. */
  onSave: (result?: unknown) => void;
  /** Hints from whoever opened the editor. The problem editor reads `problemType`. */
  extraProps?: Record<string, any>;
}
