# Problem Editor

### App ID: `org.openedx.frontend.app.authoring.problemEditor`

### Widget ID: `org.openedx.frontend.widget.authoring.problemEditor.v1`

### Slot ID: `org.openedx.frontend.slot.authoring.xblockEditor.v1`

The Problem editor, for `problem` blocks: the type picker for a new problem, then the visual, Markdown or OLX editor. It reads `problemType` from the slot's `extraProps`, to open a new problem of that type.

The editor is a widget in the [XBlock Editor slot](../../slots/XBlockEditorSlot/README.md), and its role, `org.openedx.frontend.role.authoring.xblockEditor.problem`, makes it the editor for the `problem` block type. Authoring inserts it by default (see `src/slots.tsx`). Its code loads the first time it shows, in a chunk of its own (`authoring-editor-problem`).

The slot's README shows how a site removes it, which gives `problem` blocks legacy Studio's editor on the unit page (Edit opens its modal, and a new block opens no editor), and how a site replaces it with an editor of its own.
