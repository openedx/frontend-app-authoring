# Video Upload Editor

### App ID: `org.openedx.frontend.app.authoring.videoUploadEditor`

### Widget ID: `org.openedx.frontend.widget.authoring.videoUploadEditor.v1`

### Slot ID: `org.openedx.frontend.slot.authoring.xblockEditor.v1`

The upload step of the video flow, for `video_upload`: not a block type, but the editor the standalone route opens to upload a video before editing the block (`/course/:courseId/editor/video_upload/:blockId`), and the one the Video editor's gallery opens in a modal for its upload button.

The editor is a widget in the [XBlock Editor slot](../../slots/XBlockEditorSlot/README.md), and its role, `org.openedx.frontend.role.authoring.xblockEditor.video_upload`, makes it the editor for the `video_upload` block type. Authoring inserts it by default (see `src/slots.tsx`). Its code loads the first time it shows, in a chunk of its own (`authoring-editor-videoUpload`).

Once a video is uploaded or its URL entered, it opens the Video editor on the same block, through the router, with the video in the query string: `/course/:courseId/editor/video/:blockId?selectedVideoId=<edx_video_id>` for an upload, `?selectedVideoUrl=<url>` for a URL. Its close button calls the slot's `onCancel`, as the other editors do.

Whoever opens it may change that through the slot's `extraProps`, as the gallery does: `onUpload` is called with the video's ID or URL in place of opening the Video editor, `onClose` in place of `onCancel`, and `onUploadError` with true when registering an upload with the course fails (and with false when the next one starts). An upload step that replaces this one reads the same three.

The slot's README shows how a site removes a widget, and how a site replaces it with an editor of its own. The upload step is part of the Video editor's flow: replace it, rather than remove it, along with the Video editor.
