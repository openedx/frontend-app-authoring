import type { App } from '@openedx/frontend-base';

import { xblockEditorApp } from '@src/editors/xblockEditorApp';

export const videoEditorAppId = 'org.openedx.frontend.app.authoring.videoEditor';
export const videoEditorWidgetId = 'org.openedx.frontend.widget.authoring.videoEditor.v1';
export const videoGalleryWidgetId = 'org.openedx.frontend.widget.authoring.videoGallery.v1';

// Each widget is built as an editor app of its own, and their slot operations are merged into this one app. Both load
// in the same chunk, because the gallery opens the editor.
const editors = [
  // The Video editor, for `video` blocks.
  xblockEditorApp({
    appId: videoEditorAppId,
    widgetId: videoEditorWidgetId,
    blockType: 'video',
    load: () => import(/* webpackChunkName: "authoring-editor-video" */ './editor'),
  }),
  // The course's video gallery, shown by `VideoSelectorPage`. Its block type, `video_gallery`, exists only in this
  // frontend, not in the backend.
  xblockEditorApp({
    appId: videoEditorAppId,
    widgetId: videoGalleryWidgetId,
    blockType: 'video_gallery',
    // Not a modal of its own: it shows in the page, or in a modal the unit page provides.
    modal: false,
    load: () => import(/* webpackChunkName: "authoring-editor-video" */ './gallery'),
  }),
];

/** The Video editor and its gallery: one app, with a widget each in the editor slot. */
const app: App = {
  appId: videoEditorAppId,
  slots: editors.flatMap((editor) => editor.slots ?? []),
};

export default app;
