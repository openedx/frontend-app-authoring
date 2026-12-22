// The library bar's public surface, which the package's `@openedx/frontend-app-authoring/widgets` subpath re-exports:
// its app, its IDs, and the props types of its slots (whose IDs are written as literals). Only light modules:
// `src/slots.tsx` imports this file, so every site loads it.

export {
  default as libraryBarApp,
  libraryBarSettingsMenuWidgetId,
  libraryBarToolsMenuWidgetId,
  libraryBarWidgetId,
} from './app';

export type { LibraryBarMenusSlotProps } from './slots/LibraryBarMenusSlot';
export type { LibraryBarSettingsMenuSlotProps } from './slots/LibraryBarSettingsMenuSlot';
export type { LibraryBarToolsMenuSlotProps } from './slots/LibraryBarToolsMenuSlot';
