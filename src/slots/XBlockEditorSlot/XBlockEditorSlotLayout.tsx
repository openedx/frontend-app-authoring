import { useSlotContext, useWidgets } from '@openedx/frontend-base';

import { xblockEditorRole } from './slotId';
import type { XBlockEditorSlotProps } from './types';

/**
 * Shows the editor for the slot's block type: the widget with the role `xblockEditorRole(blockType)`. If there are
 * several, the last one wins, so a widget a site adds replaces the one an app added. If there are none, it shows the
 * default content, the block in an iframe.
 */
export const XBlockEditorSlotLayout = () => {
  const { blockType } = useSlotContext() as unknown as XBlockEditorSlotProps;
  const widgets = useWidgets();
  const editor = widgets.byRole(xblockEditorRole(blockType)).slice(-1);
  // eslint-disable-next-line react/jsx-no-useless-fragment
  return <>{editor.length > 0 ? editor : widgets.byId('defaultContent')}</>;
};
