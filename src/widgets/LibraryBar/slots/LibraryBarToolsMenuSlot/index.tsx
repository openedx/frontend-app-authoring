import { useIntl } from '@openedx/frontend-base';

import { ContextBarMenu } from '@src/generic/context-bar';

import { useLibraryToolsMenuItems } from '../../hooks';
import messages from '../../messages';

export const libraryBarToolsMenuSlotId = 'org.openedx.frontend.slot.authoring.libraryBar.toolsMenu.v1';

export interface LibraryBarToolsMenuSlotProps {
  libraryId: string;
}

/** The library bar's Tools menu. Its built-in items are the slot's default content. */
const LibraryBarToolsMenuSlot = ({ libraryId }: LibraryBarToolsMenuSlotProps) => {
  const intl = useIntl();
  const items = useLibraryToolsMenuItems(libraryId);
  return (
    <ContextBarMenu
      slotId={libraryBarToolsMenuSlotId}
      toggleId="context-bar-tools-menu"
      label={intl.formatMessage(messages['header.links.tools'])}
      items={items}
      slotProps={{ libraryId }}
    />
  );
};

export default LibraryBarToolsMenuSlot;
