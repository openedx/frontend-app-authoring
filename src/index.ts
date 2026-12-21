// Authoring's public surface. Everything exported here is part of the app's contract (frontend-base ADR 0018,
// section 6): removing or changing a name is a breaking change. A name belongs here only when a README under src/
// uses it, or a known plugin does. `index.test.ts` keeps every README import honest.

// The app, and its routes for sites that compose their own.
export { default as authoringApp } from './app';
export { default as authoringRoutes } from './routes';

// The props types of the slots Authoring offers. The path ends in `/index` because `./slots` alone resolves to
// `slots.tsx`, which holds the slot operations Authoring adds.
export * from './slots/index';

// What the slot READMEs' examples build on.
export {
  OutlineSidebarPagesContext,
  useOutlineSidebarPagesContext,
} from './course-outline/outline-sidebar/OutlineSidebarPagesContext';
export {
  UnitSidebarPagesContext,
  useUnitSidebarPagesContext,
} from './course-unit/unit-sidebar/UnitSidebarPagesContext';
export { ImageSettingsModalForm } from './editors/sharedComponents/ImageUploadModal/ImageSettingsModal';
export { CoursePromotionCard } from './schedule-and-details/basic-section';
