import type { App } from '@openedx/frontend-base';

import { xblockEditorApp } from '@src/editors/xblockEditorApp';

export const videoEditorAppId = 'org.openedx.frontend.app.authoring.videoEditor';
export const videoEditorWidgetId = 'org.openedx.frontend.widget.authoring.videoEditor.v1';
export const videoGalleryWidgetId = 'org.openedx.frontend.widget.authoring.videoGallery.v1';

// The widgets, each built as an editor app of its own, then merged into this one. Both load in the same chunk: the
// gallery opens the editor.
const editors = [
  // The Video editor, for `video` blocks.
  xblockEditorApp({
    appId: videoEditorAppId,
    widgetId: videoEditorWidgetId,
    blockType: 'video',
    load: () => import(/* webpackChunkName: "authoring-editor-video" */ './editor'),
  }),
  // The course's video gallery, for the `video_gallery` pseudo block type: `VideoSelectorPage` shows it.
  xblockEditorApp({
    appId: videoEditorAppId,
    widgetId: videoGalleryWidgetId,
    blockType: 'video_gallery',
    // Shown in the page, or in the unit page's modal.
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
