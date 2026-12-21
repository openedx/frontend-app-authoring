import { useCallback, useMemo } from 'react';
import {
  isWidgetOptionsOperation,
  matchesWidgetId,
  useWidgetOperations,
  useWidgetsForId,
} from '@openedx/frontend-base';

import type { WaffleFlagsStatus } from '@src/data/api';
import { isEditorOptedOut } from '@src/editors/editorOptOuts';

import { xblockEditorRole, xblockEditorSlotId } from './slotId';

/**
 * Which block types this site has an editor for, for code outside the editor slot. The unit page uses it to choose
 * between this app's editor and legacy Studio's modal, and the add flows use it before they open an editor on a new
 * block.
 *
 * A block type has an editor when the slot currently has a widget with its role (`xblockEditorRole(blockType)`). So if
 * a site removes an editor's widget, that block type just gets the legacy modal.
 */
export const useXBlockEditors = () => {
  const { identified } = useWidgetsForId(xblockEditorSlotId);
  const operations = useWidgetOperations(xblockEditorSlotId);

  // The widget the slot's layout shows for `blockType`: the last with its role.
  const editorFor = useCallback((blockType: string) => {
    const role = xblockEditorRole(blockType);
    const editors = identified.filter((widget) => widget.role === role);
    return editors.length > 0 ? editors[editors.length - 1] : undefined;
  }, [identified]);

  /**
   * Whether this app opens its own editor for `blockType`. If the course's waffle flags are given and they switch the
   * block type's editor off (`editorOptOuts.ts`), the course gets legacy Studio's editor instead.
   */
  const hasBuiltInEditor = useCallback((
    blockType: string,
    waffleFlags?: Pick<WaffleFlagsStatus, 'useNewPdfEditor'>,
  ): boolean => (
    !!editorFor(blockType) && !(waffleFlags && isEditorOptedOut(blockType, waffleFlags))
  ), [editorFor]);

  /**
   * Whether the editor for `blockType` needs the block to exist before it opens: its `needsExistingBlock` option
   * (`XBlockEditorWidgetOptions`).
   */
  const needsExistingBlock = useCallback((blockType: string): boolean => {
    const editor = editorFor(blockType);
    if (!editor) {
      return false;
    }
    // Merged in the order the operations were declared, as the widget's own `useWidgetOptions()` merges them.
    const options: Record<string, unknown> = operations
      .filter(isWidgetOptionsOperation)
      .filter((operation) => matchesWidgetId(editor, operation.relatedId))
      .reduce<Record<string, unknown>>((merged, operation) => ({ ...merged, ...operation.options }), {});
    return options.needsExistingBlock === true;
  }, [editorFor, operations]);

  return useMemo(() => ({ hasBuiltInEditor, needsExistingBlock }), [hasBuiltInEditor, needsExistingBlock]);
};
