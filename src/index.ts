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
export { lazySidebarPage } from './generic/sidebar/lazySidebarPage';
export { type SidebarPageDefinition, type SidebarPageOptions, sidebarPageOperations } from './generic/sidebar/pages';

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
  getTagsPermissions,
  getViewTeamPermissions,
} from './authz/permissionHelpers';

// Course data and helpers: settings, block types and keys, visibility, help links, block counts and field drafts.
export { COURSE_BLOCK_NAMES } from './constants';
export { useCourseSettings } from './data/apiHooks';
export { VisibilityTypes } from './data/constants';
export type { SelectionState, XBlock } from './data/types';
export { COMPONENT_TYPES } from './generic/block-type-utils/constants';
export { ContainerType, getBlockType, getLibraryId, normalizeContainerType } from './generic/key-utils';
export { useHelpUrls } from './help-urls/hooks';
export { useFieldDraft } from './hooks/useFieldDraft';
export { useGetBlockTypes } from './search-manager';

// The course's context, and the iframe that shows its blocks.
export { useCourseAuthoringContext } from './CourseAuthoringContext';
export { useIframe } from './generic/hooks/context/hooks';
export { IframeProvider } from './generic/hooks/context/iFrameContext';

// The sidebar's parts: what a sidebar page is built with.
export { SidebarContent, SidebarSection, SidebarTitle } from './generic/sidebar';
export { AlignSidebar } from './generic/sidebar/AlignSidebar';
export { BlockCardButton, type BlockTemplate } from './generic/sidebar/BlockCardButton';

// Shared parts of Authoring's pages.
export { default as AlertMessage } from './generic/alert-message';
export { ComponentCountSnippet, getItemIcon } from './generic/block-type-utils';
export { useClipboard } from './generic/clipboard';
export { default as ConfigureModalAdvancedTab } from './generic/configure-modal/AdvancedTab';
export { DATEPICKER_TYPES, DatepickerControl } from './generic/datepicker-control';
export { default as DeleteModal } from './generic/delete-modal/DeleteModal';
export { HelpSidebarLink, otherLinkURLParams } from './generic/help-sidebar';
export { LibraryReferenceCard } from './generic/library-reference-card/LibraryReferenceCard';
export { default as Loading } from './generic/Loading';
export { ToastContext } from './generic/toast-context';
export { UnlinkModal, useUnlinkDownstream } from './generic/unlink-modal';

// Content tags.
export { ContentTagsDrawerSheet, ContentTagsSnippet } from './content-tags-drawer';
export { useContentData } from './content-tags-drawer/data/apiHooks';

// The library component picker, for adding library content to a course.
export { invalidateLinksQuery } from './course-libraries/data/apiHooks';
export { ComponentPicker, type SelectedComponent } from './library-authoring';
export { type ComponentSelectedEvent } from './library-authoring/common/context/ComponentPickerContext';
export { MultiLibraryProvider } from './library-authoring/common/context/MultiLibraryContext';
export { SidebarFilters } from './library-authoring/library-filters/SidebarFilters';
export { ContentType as LibraryContentType } from './library-authoring/routes';

// The course outline: its context, its sidebar's state, its data, and how its blocks move.
export { useCourseOutlineContext } from './course-outline/CourseOutlineContext';
export {
  useConfigureSection,
  useConfigureSubsection,
  useCourseDetails as useOutlineCourseDetails,
  useCourseItemData,
  useCreateCourseBlock,
  useDeleteCourseItem,
  useDuplicateItem as useDuplicateCourseItem,
  useUpdateCourseSectionHighlights,
} from './course-outline/data/apiHooks';
export { courseOutlineQueryKeys } from './course-outline/data/queryKeys';
export type { ConfigureSectionData, ConfigureSubsectionData } from './course-outline/data/types';
export {
  applyReorderMove,
  canMoveSection,
  possibleSubsectionMoves,
  possibleUnitMoves,
} from './course-outline/drag-helper/utils';
export { type HighlightData, HighlightsCard } from './course-outline/highlights-modal/HighlightsModal';
export { useOutlineSidebarContext } from './course-outline/outline-sidebar/OutlineSidebarContext';
export { useCreateBlockSidebar } from './course-outline/state';
export { courseIDtoBlockID, withUpstreamGuard } from './course-outline/utils';

// The unit page: its context, its sidebar's state, its data, and the parts its sidebar shares with the outline's.
export { messageTypes as unitIframeMessageTypes } from './course-unit/constants';
export { useCourseUnitContext } from './course-unit/CourseUnitContext';
export {
  useConfigureUnitWithPageUpdates,
  useCourseSectionVertical,
  useCourseUnitXBlockInfo,
  useCourseVerticalChildren,
  useDeleteUnitItem,
  useDuplicateUnitItem,
  useReloadCourseUnit,
} from './course-unit/data/apiHooks';
export { useHandleCreateNewCourseXBlock } from './course-unit/hooks';
export { dispatchShowMoveXBlockModal } from './course-unit/iframeEvents';
export { extractCourseUnitId } from './course-unit/legacy-sidebar/utils';
export { GenericUnitInfoSettings } from './course-unit/unit-sidebar/unit-info/GenericUnitInfoSettings';
export { default as UnitPublishControls } from './course-unit/unit-sidebar/unit-info/PublishControls';
export { useUnitSidebarContext } from './course-unit/unit-sidebar/UnitSidebarContext';
export { default as XBlockContainerIframe } from './course-unit/xblock-container-iframe';

// The block editors, opened from the unit sidebar's Add page.
export { ProblemTypeKeys } from './editors/data/constants/problem';
export { default as EditorPage } from './editors/EditorPage';
export { hasBuiltInEditor } from './editors/hasBuiltInEditor';
export { default as VideoSelectorPage } from './editors/VideoSelectorPage';

// The content search, loaded on first render.
export { default as LazySearchModal } from './search-modal/LazySearchModal';
