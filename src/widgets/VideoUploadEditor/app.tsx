import { xblockEditorApp } from '@src/editors/xblockEditorApp';

export const videoUploadEditorAppId = 'org.openedx.frontend.app.authoring.videoUploadEditor';
export const videoUploadEditorWidgetId = 'org.openedx.frontend.widget.authoring.videoUploadEditor.v1';

/**
 * The Video editor's upload step, opened by the standalone `video_upload` editor route and by the gallery. The
 * `video_upload` block type exists only in this frontend, not in the backend.
 */
const app = xblockEditorApp({
  appId: videoUploadEditorAppId,
  widgetId: videoUploadEditorWidgetId,
  blockType: 'video_upload',
  // Not a modal of its own: it shows in the page, or in a modal the gallery provides.
  modal: false,
  load: () => import(/* webpackChunkName: "authoring-editor-videoUpload" */ './editor'),
});

export default app;
