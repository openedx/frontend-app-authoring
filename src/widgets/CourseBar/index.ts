// The course bar's public exports: its app, its IDs, and its slots' props types. Slot IDs are not exported, because
// they are written as string literals. The package's `@openedx/frontend-app-authoring/widgets` subpath re-exports
// these. `src/slots.tsx` imports this file, so every site loads it: keep its imports small.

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
