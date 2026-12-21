# Video Editor

### App ID: `org.openedx.frontend.app.authoring.videoEditor`

### Widget IDs: `org.openedx.frontend.widget.authoring.videoEditor.v1` (editor), `org.openedx.frontend.widget.authoring.videoGallery.v1` (gallery)

### Slot ID: `org.openedx.frontend.slot.authoring.xblockEditor.v1`

The Video editor, for `video` blocks: the video's source, transcripts, thumbnail, license and other settings. Along with it, the course's video gallery, where the author picks a video of the course (or uploads one) for a `video` block.

Both are widgets in the [XBlock Editor slot](../../slots/XBlockEditorSlot/README.md), added by the one app. Their roles make the editor the one for the `video` block type, `org.openedx.frontend.role.authoring.xblockEditor.video`, and the gallery the one for `video_gallery`, `org.openedx.frontend.role.authoring.xblockEditor.video_gallery`. Like `video_upload`, `video_gallery` is not a block type: it names the gallery, which `VideoSelectorPage` shows in the slot, in the editor context of the `video` block (so `useEditorContext().blockType` is `video` there). Authoring inserts both by default (see `src/slots.tsx`). Their code loads the first time either shows, in a chunk of its own (`authoring-editor-video`).

The gallery opens on the unit page, when the course uses the video gallery flow (adding a video, or editing one), and on its own route (`/course/:courseId/editor/course-videos/:blockId`). On the unit page it gets the slot's `onSave` and `onCancel`: picking a video calls `onSave`. Its route passes neither, so the gallery goes on by itself: picking a video opens the Video editor, through the router, and closing it goes back where it came from. A gallery that replaces this one does the same.

The gallery's upload button opens the upload step in a modal, through the slot, as the editor for `video_upload` (see the [Video Upload Editor's README](../VideoUploadEditor/README.md)). It passes its own callbacks in the slot's `extraProps`: `onUpload`, called with the video's ID or URL, on which the gallery opens the Video editor itself; `onClose`; and `onUploadError`, called with true when registering an upload with the course fails. When no widget in the slot has the role for `video_upload`, the gallery has no upload button, and does not open the upload step for a course with no videos.

On the standalone editor page, the gallery's route and the upload step open the editor with the video the author picked in the query string: `?selectedVideoId=<edx_video_id>` for a video of the course, `?selectedVideoUrl=<url>` for a URL. The editor starts from that video instead of the block's own. In a course with the new video uploads page, its Replace video button opens the gallery. An editor that replaces this one reads the same two parameters.

The slot's README shows how a site removes a widget, which for `video` gives legacy Studio's editor on the unit page (Edit opens its modal, and a new block opens no editor), and how a site replaces it with an editor of its own. Without a gallery, `VideoSelectorPage` shows what the slot shows for a block type with no editor, its default content: for a course's `video` block, only what a learner sees, with no way to save. So a site that removes the gallery but keeps the video editor should leave the `useVideoGalleryFlow` waffle flag off.
