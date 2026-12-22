// The course bar's public surface, which the package's `@openedx/frontend-app-authoring/widgets` subpath re-exports:
// its app, its IDs, and the props types of its slots (whose IDs are written as literals). Only light modules:
// `src/slots.tsx` imports this file, so every site loads it.

export {
  default as courseBarApp,
  courseBarContentMenuWidgetId,
  courseBarSettingsMenuWidgetId,
  courseBarToolsMenuWidgetId,
  courseBarWidgetId,
} from './app';

export type { CourseBarContentMenuSlotProps } from './slots/CourseBarContentMenuSlot';
export type { CourseBarMenusSlotProps } from './slots/CourseBarMenusSlot';
export type { CourseBarSettingsMenuSlotProps } from './slots/CourseBarSettingsMenuSlot';
export type { CourseBarToolsMenuSlotProps } from './slots/CourseBarToolsMenuSlot';
