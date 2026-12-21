// Authoring's public API. Everything exported here is part of the app's contract (frontend-base ADR 0018, section 6),
// so removing or changing a name is a breaking change.
//
// A name belongs here only when a README under src/ uses it, a known plugin uses it, or a widget under src/widgets
// imports it. A widget may be hosted in another package, so whatever it takes from Authoring is public, even though it
// imports it through `@src` here. A widget's own names are exported from the widgets subpath
// (`@openedx/frontend-app-authoring/widgets`), never from here.
//
// `index.test.ts` checks every README import against the exports, and `widgets/widgetBoundary.test.ts` checks every
// widget's imports.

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

// What widgets outside this package build on: a widget hosted in another package uses the same parts as Authoring's.
export { default as AuthoringWidgetProviders } from './AuthoringWidgetProviders';
export {
  ContextBar,
  type ContextBarContext,
  type ContextBarFrameProps,
  ContextBarIdentity,
  type ContextBarIdentityProps,
  ContextBarLoading,
  ContextBarMenu,
  type ContextBarMenuItem,
  type ContextBarMenuProps,
  type ContextBarProps,
} from './generic/context-bar';

// What Authoring's own widgets take from the rest of the package.

// Config and the app ID.
export { type AuthoringConfig, getAuthoringConfig } from './config';
export { appId as authoringAppId } from './constants';

// Authoring's route roles. (A widget that links to another app writes that app's role itself.)
export {
  authoringCourseRole,
  authoringEditorRole,
  authoringEmbedRole,
  authoringLibraryRole,
  authoringRole,
  authoringTaxonomyRole,
  studioHomeRole,
  studioLibrariesRole,
  studioTaxonomiesRole,
} from './constants';
export { isStudioRoute } from './provides';

// Paths to Authoring's pages.
export { getAuthoringPath } from './paths';
export { getPagePath } from './utils';

// Data hooks, and what their results are read with.
export { useCourseDetails } from './data/apiHooks';
export { RequestStatus } from './data/constants';
export { useWaffleFlags } from './data/waffleFlags';
export { useContentLibrary } from './library-authoring/data/apiHooks';
export { useStudioHomeData } from './studio-home/data/apiHooks';

// The library pages' query parameters, and the sidebar actions they open.
export { SidebarActions } from './library-authoring/common/context/SidebarContext';
export { LibQueryParamKeys } from './library-authoring/routes';

// Authorization: the user's permissions, the permission sets of Studio's pages, and the Admin Console's scope links.
export { getAdminConsoleScopeUrl } from './authz/adminConsole';
export { useUserPermissions } from './authz/data/apiHooks';
export { useCourseUserPermissions } from './authz/hooks';
export {
  getAdvancedSettingsPermissions,
  getCertificatesPermissions,
  getChecklistsPermissions,
  getCourseOutlinePermissions,
  getCourseTeamPermissions,
  getCourseUpdatesPermissions,
  getFilesPermissions,
  getGradingPermissions,
  getGroupConfigurationsPermissions,
  getImportExportPermissions,
  getLibraryUpdatesPermissions,
  getPagesAndResourcesPermissions,
  getScheduleAndDetailsPermissions,
  getViewTeamPermissions,
} from './authz/permissionHelpers';

// The content search, loaded on first render.
export { default as LazySearchModal } from './search-modal/LazySearchModal';
