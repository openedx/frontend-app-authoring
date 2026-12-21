// The slot's ID and its widgets' roles, in a module of their own. Every site loads the editor apps, and they import
// these from here so that they do not load the slot's own code.
export const xblockEditorSlotId = 'org.openedx.frontend.slot.authoring.xblockEditor.v1';

/**
 * The role of the widget that edits `blockType` in the editor slot. The slot's layout shows the widget whose role
 * matches the slot's block type.
 */
export const xblockEditorRole = (blockType: string) => `org.openedx.frontend.role.authoring.xblockEditor.${blockType}`;
