import { xblockEditorApp } from '@src/editors/xblockEditorApp';

export const pdfEditorAppId = 'org.openedx.frontend.app.authoring.pdfEditor';
export const pdfEditorWidgetId = 'org.openedx.frontend.widget.authoring.pdfEditor.v1';

/** The PDF editor, for `pdf` blocks. A course can switch it off with the `useNewPdfEditor` waffle flag. */
const app = xblockEditorApp({
  appId: pdfEditorAppId,
  widgetId: pdfEditorWidgetId,
  blockType: 'pdf',
  load: () => import(/* webpackChunkName: "authoring-editor-pdf" */ './editor'),
});

export default app;
