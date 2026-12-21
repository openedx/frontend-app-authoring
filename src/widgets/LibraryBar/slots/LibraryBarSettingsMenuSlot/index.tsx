import { useIntl } from '@openedx/frontend-base';

import { ContextBarMenu } from '@src/generic/context-bar';
import { useContentLibrary } from '@src/library-authoring/data/apiHooks';

import { useLibrarySettingsMenuItems } from '../../hooks';
import messages from '../../messages';

export const libraryBarSettingsMenuSlotId = 'org.openedx.frontend.slot.authoring.libraryBar.settingsMenu.v1';

export interface LibraryBarSettingsMenuSlotProps {
  libraryId: string;
}

/**
 * The library bar's Settings menu. Its built-in items, those the user may see, are the slot's default content. Whether
 * the user can edit the library comes from the library's own query, which the library pages share.
 */
const LibraryBarSettingsMenuSlot = ({ libraryId }: LibraryBarSettingsMenuSlotProps) => {
  const intl = useIntl();
  const { data: libraryData } = useContentLibrary(libraryId);
  const items = useLibrarySettingsMenuItems(libraryId, !libraryData?.canEditLibrary);
  return (
    <ContextBarMenu
      slotId={libraryBarSettingsMenuSlotId}
      toggleId="context-bar-settings-menu"
      label={intl.formatMessage(messages['header.links.settings'])}
      items={items}
      slotProps={{ libraryId }}
    />
  );
};

export default LibraryBarSettingsMenuSlot;
