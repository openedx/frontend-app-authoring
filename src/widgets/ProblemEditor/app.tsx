import { xblockEditorApp } from '@src/editors/xblockEditorApp';

export const problemEditorAppId = 'org.openedx.frontend.app.authoring.problemEditor';
export const problemEditorWidgetId = 'org.openedx.frontend.widget.authoring.problemEditor.v1';

/** The Problem editor, for `problem` blocks. It reads `problemType` from the slot's `extraProps`. */
const app = xblockEditorApp({
  appId: problemEditorAppId,
  widgetId: problemEditorWidgetId,
  blockType: 'problem',
  load: () => import(/* webpackChunkName: "authoring-editor-problem" */ './editor'),
});

export default app;
