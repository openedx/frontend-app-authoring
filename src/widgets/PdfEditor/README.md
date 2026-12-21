# PDF Editor

### App ID: `org.openedx.frontend.app.authoring.pdfEditor`

### Widget ID: `org.openedx.frontend.widget.authoring.pdfEditor.v1`

### Slot ID: `org.openedx.frontend.slot.authoring.xblockEditor.v1`

The PDF editor, for `pdf` blocks. A course can switch it off in favour of the block's own editor with the `useNewPdfEditor` waffle flag: the unit page then opens legacy Studio's modal for PDF blocks, whichever widget edits them.

The editor is a widget in the [XBlock Editor slot](../../slots/XBlockEditorSlot/README.md), and its role, `org.openedx.frontend.role.authoring.xblockEditor.pdf`, makes it the editor for the `pdf` block type. Authoring inserts it by default (see `src/slots.tsx`). Its code loads the first time it shows, in a chunk of its own (`authoring-editor-pdf`).

The slot's README shows how a site removes it, which gives `pdf` blocks legacy Studio's editor on the unit page (Edit opens its modal, and a new block opens no editor), and how a site replaces it with an editor of its own.
