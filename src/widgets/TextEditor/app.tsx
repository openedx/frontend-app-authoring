import { xblockEditorApp } from '@src/editors/xblockEditorApp';

export const textEditorAppId = 'org.openedx.frontend.app.authoring.textEditor';
export const textEditorWidgetId = 'org.openedx.frontend.widget.authoring.textEditor.v1';

/** The Text editor, for `html` blocks. */
const app = xblockEditorApp({
  appId: textEditorAppId,
  widgetId: textEditorWidgetId,
  blockType: 'html',
  load: () => import(/* webpackChunkName: "authoring-editor-text" */ './editor'),
});

export default app;
