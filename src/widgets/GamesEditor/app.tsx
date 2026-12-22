import { xblockEditorApp } from '@src/editors/xblockEditorApp';

export const gamesEditorAppId = 'org.openedx.frontend.app.authoring.gamesEditor';
export const gamesEditorWidgetId = 'org.openedx.frontend.widget.authoring.gamesEditor.v1';

/**
 * The Games editor, for `games` blocks. It saves through the block's own handlers, so the block must exist before it
 * opens.
 */
const app = xblockEditorApp({
  appId: gamesEditorAppId,
  widgetId: gamesEditorWidgetId,
  blockType: 'games',
  needsExistingBlock: true,
  load: () => import(/* webpackChunkName: "authoring-editor-games" */ './editor'),
});

export default app;
