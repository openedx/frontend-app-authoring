import { renderHook } from '@testing-library/react';
import { WidgetOperationTypes } from '@openedx/frontend-base';

import { waffleFlagDefaults } from '@src/data/api';
import { addSlotOperations, addTestApp, initializeMocks } from '@src/testUtils';
import { gamesEditorWidgetId } from '@src/widgets/GamesEditor';
import { textEditorWidgetId } from '@src/widgets/TextEditor';

import { xblockEditorRole, xblockEditorSlotId } from './slotId';
import { addXBlockEditorApps } from './testUtils';
import { useXBlockEditors } from './useXBlockEditors';

const renderLookup = () => renderHook(() => useXBlockEditors()).result.current;

const dragAndDropEditor = {
  slotId: xblockEditorSlotId,
  id: 'org.example.widget.dragAndDropEditor',
  role: xblockEditorRole('drag-and-drop-v2'),
  op: WidgetOperationTypes.APPEND as const,
  element: <p>Drag and drop editor</p>,
};

describe('useXBlockEditors', () => {
  beforeEach(() => {
    initializeMocks();
    addXBlockEditorApps();
  });

  it('has an editor for each of Authoring\'s block types', () => {
    const { hasBuiltInEditor } = renderLookup();
    expect(hasBuiltInEditor('games', waffleFlagDefaults)).toBe(true);
    expect(hasBuiltInEditor('html', waffleFlagDefaults)).toBe(true);
    expect(hasBuiltInEditor('html')).toBe(true);
    expect(hasBuiltInEditor('video_upload')).toBe(true);
    expect(hasBuiltInEditor('video_gallery')).toBe(true);
  });

  it('has no editor for a block type no widget has the role for', () => {
    const { hasBuiltInEditor } = renderLookup();
    expect(hasBuiltInEditor('drag-and-drop-v2', waffleFlagDefaults)).toBe(false);
    expect(hasBuiltInEditor('', waffleFlagDefaults)).toBe(false);
  });

  // The PDF block has a studio_view of its own; a course may prefer it.
  it('honours the course\'s opt-out flag for a block type that has one, when given the flags', () => {
    const { hasBuiltInEditor } = renderLookup();
    expect(hasBuiltInEditor('pdf', { ...waffleFlagDefaults, useNewPdfEditor: true })).toBe(true);
    expect(hasBuiltInEditor('pdf', { ...waffleFlagDefaults, useNewPdfEditor: false })).toBe(false);
    expect(hasBuiltInEditor('pdf')).toBe(true);
  });

  it('says which editors need the block to exist first, from their options', () => {
    const { needsExistingBlock } = renderLookup();
    expect(needsExistingBlock('games')).toBe(true);
    expect(needsExistingBlock('html')).toBe(false);
    expect(needsExistingBlock('drag-and-drop-v2')).toBe(false);
  });

  it('reads the options a site sets on an editor', () => {
    addSlotOperations([
      {
        slotId: xblockEditorSlotId,
        op: WidgetOperationTypes.OPTIONS,
        relatedId: textEditorWidgetId,
        options: { needsExistingBlock: true },
      },
      {
        slotId: xblockEditorSlotId,
        op: WidgetOperationTypes.OPTIONS,
        relatedId: gamesEditorWidgetId,
        options: { needsExistingBlock: false },
      },
    ]);
    const { needsExistingBlock } = renderLookup();
    expect(needsExistingBlock('html')).toBe(true);
    expect(needsExistingBlock('games')).toBe(false);
  });

  // A single REMOVE operation takes out a built-in editor, everywhere this app checks for it.
  it('has no editor for a block type whose widget a site removed', () => {
    addSlotOperations([{
      slotId: xblockEditorSlotId,
      op: WidgetOperationTypes.REMOVE,
      relatedId: gamesEditorWidgetId,
    }]);
    const { hasBuiltInEditor, needsExistingBlock } = renderLookup();
    expect(hasBuiltInEditor('games', waffleFlagDefaults)).toBe(false);
    expect(needsExistingBlock('games')).toBe(false);
    expect(hasBuiltInEditor('html', waffleFlagDefaults)).toBe(true);
  });

  it('has an editor for a block type a later app adds a widget with the role for', () => {
    addTestApp({ slots: [dragAndDropEditor] });
    const { hasBuiltInEditor, needsExistingBlock } = renderLookup();
    expect(hasBuiltInEditor('drag-and-drop-v2', waffleFlagDefaults)).toBe(true);
    expect(needsExistingBlock('drag-and-drop-v2')).toBe(false);
  });

  it('reads the options of the last widget with the role, the one the slot shows', () => {
    addTestApp({
      slots: [
        { ...dragAndDropEditor, id: 'org.example.widget.firstEditor' },
        {
          slotId: xblockEditorSlotId,
          op: WidgetOperationTypes.OPTIONS,
          relatedId: 'org.example.widget.firstEditor',
          options: { needsExistingBlock: true },
        },
        { ...dragAndDropEditor, id: 'org.example.widget.secondEditor' },
      ],
    });
    expect(renderLookup().needsExistingBlock('drag-and-drop-v2')).toBe(false);
  });

  it('has an editor for a block type whose built-in editor a site replaced with a widget of the same role', () => {
    addSlotOperations([{
      slotId: xblockEditorSlotId,
      id: 'org.example.widget.gamesEditor',
      role: xblockEditorRole('games'),
      op: WidgetOperationTypes.REPLACE,
      relatedId: gamesEditorWidgetId,
      element: <p>My games editor</p>,
    }]);
    const { hasBuiltInEditor, needsExistingBlock } = renderLookup();
    expect(hasBuiltInEditor('games', waffleFlagDefaults)).toBe(true);
    // The built-in editor's options are set on its widget ID, which the replacement does not have.
    expect(needsExistingBlock('games')).toBe(false);
  });
});
