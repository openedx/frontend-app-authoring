import { Slot } from '@openedx/frontend-base';

export const libraryBarMenusSlotId = 'org.openedx.frontend.slot.authoring.libraryBar.menus.v1';

export interface LibraryBarMenusSlotProps {
  libraryId: string;
}

/**
 * The library bar's menus. It has no default content: the Settings and Tools menus are widgets the library bar adds
 * to it, so a site can remove one or add its own. Kept free of the menus' code, which loads with the bar.
 */
const LibraryBarMenusSlot = ({ libraryId }: LibraryBarMenusSlotProps) => (
  <Slot id={libraryBarMenusSlotId} libraryId={libraryId} />
);

export default LibraryBarMenusSlot;
