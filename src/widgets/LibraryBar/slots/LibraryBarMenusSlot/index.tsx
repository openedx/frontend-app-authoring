import { Slot } from '@openedx/frontend-base';

export const libraryBarMenusSlotId = 'org.openedx.frontend.slot.authoring.libraryBar.menus.v1';

export interface LibraryBarMenusSlotProps {
  libraryId: string;
}

/**
 * The slot for the library bar's menus. It has no default content. The library bar adds the Settings and Tools menus
 * to it as widgets, so a site can remove one or add its own. This file does not import the menus' code, which loads
 * with the bar.
 */
const LibraryBarMenusSlot = ({ libraryId }: LibraryBarMenusSlotProps) => (
  <Slot id={libraryBarMenusSlotId} libraryId={libraryId} />
);

export default LibraryBarMenusSlot;
