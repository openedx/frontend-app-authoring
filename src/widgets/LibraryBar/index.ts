// The library bar's public exports: its app, its IDs, and its slots' props types. Slot IDs are not exported, because
// they are written as string literals. The package's `@openedx/frontend-app-authoring/widgets` subpath re-exports
// these. `src/slots.tsx` imports this file, so every site loads it: keep its imports small.

export {
  default as libraryBarApp,
  libraryBarSettingsMenuWidgetId,
  libraryBarToolsMenuWidgetId,
  libraryBarWidgetId,
} from './app';

export type { LibraryBarMenusSlotProps } from './slots/LibraryBarMenusSlot';
export type { LibraryBarSettingsMenuSlotProps } from './slots/LibraryBarSettingsMenuSlot';
export type { LibraryBarToolsMenuSlotProps } from './slots/LibraryBarToolsMenuSlot';
