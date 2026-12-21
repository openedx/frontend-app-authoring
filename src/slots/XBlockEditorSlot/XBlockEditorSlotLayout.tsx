import { useSlotContext, useWidgets } from '@openedx/frontend-base';

import { xblockEditorRole } from './slotId';
import type { XBlockEditorSlotProps } from './types';

/**
 * Shows the editor for the slot's block type: the widget with its role (`xblockEditorRole(blockType)`), or the last of
 * them when there are several, so that a widget a site adds takes over from an app's. Otherwise the default content,
 * the block's own editor in an iframe.
 */
export const XBlockEditorSlotLayout = () => {
  const { blockType } = useSlotContext() as unknown as XBlockEditorSlotProps;
  const widgets = useWidgets();
  const editor = widgets.byRole(xblockEditorRole(blockType)).slice(-1);
  // eslint-disable-next-line react/jsx-no-useless-fragment
  return <>{editor.length > 0 ? editor : widgets.byId('defaultContent')}</>;
};
