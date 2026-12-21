# Text Editor

### App ID: `org.openedx.frontend.app.authoring.textEditor`

### Widget ID: `org.openedx.frontend.widget.authoring.textEditor.v1`

### Slot ID: `org.openedx.frontend.slot.authoring.xblockEditor.v1`

The Text editor, for `html` blocks: a rich text editor (TinyMCE) with a raw HTML mode.

The editor is a widget in the [XBlock Editor slot](../../slots/XBlockEditorSlot/README.md), and its role, `org.openedx.frontend.role.authoring.xblockEditor.html`, makes it the editor for the `html` block type. Authoring inserts it by default (see `src/slots.tsx`). Its code loads the first time it shows, in a chunk of its own (`authoring-editor-text`).

The slot's README shows how a site removes it, which gives `html` blocks legacy Studio's editor on the unit page (Edit opens its modal, and a new block opens no editor), and how a site replaces it with an editor of its own.
