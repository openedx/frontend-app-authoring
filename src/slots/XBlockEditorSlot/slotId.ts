// The slot's ID and its widgets' roles, alone in a module of their own: the editor apps, which every site loads, add
// their widgets by them, without loading the host's code.
export const xblockEditorSlotId = 'org.openedx.frontend.slot.authoring.xblockEditor.v1';

/**
 * The role of the widget that edits `blockType` in the editor slot. The slot's layout shows the widget with the role
 * for the slot's block type.
 */
export const xblockEditorRole = (blockType: string) => `org.openedx.frontend.role.authoring.xblockEditor.${blockType}`;
