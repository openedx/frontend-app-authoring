import { xblockEditorApp } from '@src/editors/xblockEditorApp';

export const videoUploadEditorAppId = 'org.openedx.frontend.app.authoring.videoUploadEditor';
export const videoUploadEditorWidgetId = 'org.openedx.frontend.widget.authoring.videoUploadEditor.v1';

/** The video upload step of the Video editor, for the `video_upload` pseudo block type of the standalone route. */
const app = xblockEditorApp({
  appId: videoUploadEditorAppId,
  widgetId: videoUploadEditorWidgetId,
  blockType: 'video_upload',
  // Shown in the page, or in the gallery's modal.
  modal: false,
  load: () => import(/* webpackChunkName: "authoring-editor-videoUpload" */ './editor'),
});

export default app;
