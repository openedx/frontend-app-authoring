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

// What widgets build on. A widget hosted in another package uses the same parts as Authoring's own widgets.
export { default as AuthoringWidgetProviders } from './AuthoringWidgetProviders';
export { type XBlockEditorAppOptions, xblockEditorApp } from './editors/xblockEditorApp';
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
export { type CourseAppSettingsAppOptions, courseAppSettingsApp } from './pages-and-resources/courseAppSettingsApp';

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

// The block editors' host, opened from the unit sidebar's Add page. (The problem types are with the editor toolkit.)
export { default as EditorPage } from './editors/EditorPage';
export { default as VideoSelectorPage } from './editors/VideoSelectorPage';
export { useXBlockEditors } from './slots/XBlockEditorSlot/useXBlockEditors';

// The content search, loaded on first render.
export { default as LazySearchModal } from './search-modal/LazySearchModal';

// What the course apps' settings are built with: the settings modal, the Pages & Resources page's context, the course's
// advanced settings, the form parts, and the alerts for a failed load or save. (The course's context, `Loading` and the
// config are above.)
export { useUpdateCourseAdvancedSettings } from './data/apiHooks';
export { default as CollapsableEditor } from './generic/CollapsableEditor';
export { default as ConnectionErrorAlert } from './generic/ConnectionErrorAlert';
export { default as FormikControl } from './generic/FormikControl';
export { default as FormSwitchGroup } from './generic/FormSwitchGroup';
export { default as PermissionDeniedAlert } from './generic/PermissionDeniedAlert';
export { default as SaveFormConnectionErrorAlert } from './generic/SaveFormConnectionErrorAlert';
export { default as AppConfigFormDivider } from './pages-and-resources/app-settings-modal/AppConfigFormDivider';
export {
  default as AppSettingsModal,
  type AppSettingsModalProps,
} from './pages-and-resources/app-settings-modal/AppSettingsModal';
export { PagesAndResourcesContext } from './pages-and-resources/PagesAndResourcesProvider';
export { convertObjectToSnakeCase, setupYupExtensions, useAppSetting, useIsMobile } from './utils';

// The editor toolkit: what the block editors are built with. A site that imports only the app from here loads none
// of it. The package declares that its modules have no side effects, so a bundler drops what nobody uses.

// The editor frame, its context, and the ways out of it.
export {
  default as EditorContainer,
  EditorModalBody,
  EditorModalWrapper,
  FooterWrapper,
} from './editors/containers/EditorContainer';
export { useHandleCancel, useLatestBlockTitle, useSendSaveEvent } from './editors/containers/EditorContainer/hooks';
export { default as editorAnalyticsEvents } from './editors/data/constants/analyticsEvt';
export type { EditorComponent } from './editors/EditorComponent';
export { useEditorContext } from './editors/EditorContext';
export { nullMethod as editorNullMethod, sendEditorEvent, useNavigateTo as useEditorNavigateTo } from './editors/hooks';
export { useEditorReturn } from './editors/useEditorReturn';

// The editor data hooks, and the Studio API and URLs they use.
export {
  type CourseVideo,
  type EditorBlock,
  type StudioView,
  useBlockAncestors,
  useBlockTitle,
  useCourseDetails as useEditorCourseDetails,
  useEditorBlock,
  useHandlerUrl,
  useProblemDefaultSettings,
  useSaveBlock,
  useStudioView,
  useTranscriptImportCheck,
  useUploadAsset,
  useUploadVideo,
  useVideoFeatures,
  useVideos,
} from './editors/data/apiHooks';
export { default as editorCmsApi, parseYoutubeId } from './editors/data/services/cms/api';
export { resolveHandlerUrl } from './editors/data/services/cms/handlerUrl';
export { downloadVideoTranscriptURL, downloadVideoTranscriptURLV2 } from './editors/data/services/cms/urls';
export { authoringKey } from './queryClient';

// Problem types.
export {
  AdvanceProblemKeys,
  AdvanceProblems,
  getAdvanceProblems,
  getProblemTypes,
  ProblemTypeKeys,
  ProblemTypes,
  ShowAnswerTypesKeys,
} from './editors/data/constants/problem';

// Transcript languages: the languages' names, and a video's transcripts listed by them.
export { videoTranscriptLanguages } from './editors/data/constants/video';
export { default as TranscriptLanguageNames } from './editors/sharedComponents/SelectionModal/LanguageNamesWidget';
export { hasTranscripts, transcriptLanguages as formatTranscriptLanguages } from './editors/utils/transcriptLanguages';

// The TinyMCE widget, the images it picks from, and the raw HTML and XML editor.
export { usePickableImages } from './editors/sharedComponents/ImageUploadModal/usePickableImages';
export { default as RawEditor } from './editors/sharedComponents/RawEditor';
export { default as TinyMceWidget } from './editors/sharedComponents/TinyMceWidget';
export {
  replaceStaticWithAsset,
  setAssetToStaticUrl,
  useEditorRef,
} from './editors/sharedComponents/TinyMceWidget/hooks';

// Shared form parts.
export { default as EditorBaseModal } from './editors/sharedComponents/BaseModal';
export { default as EditorButton } from './editors/sharedComponents/Button';
export { default as EditorCheckboxField } from './editors/sharedComponents/CheckboxField';
export { default as CollapsibleFormWidget } from './editors/sharedComponents/CollapsibleFormWidget/CollapsibleFormWidget';
export { default as EditorErrorAlert } from './editors/sharedComponents/ErrorAlerts/ErrorAlert';
export { default as UploadErrorAlert } from './editors/sharedComponents/ErrorAlerts/UploadErrorAlert';
export { default as ExpandableTextArea } from './editors/sharedComponents/ExpandableTextArea';
export { FileInput, fileInput as useFileInput } from './editors/sharedComponents/FileInput';
export { default as EditorSelectableBox } from './editors/sharedComponents/SelectableBox';
export { default as SelectionModal } from './editors/sharedComponents/SelectionModal';
export { default as EditorTextField } from './editors/sharedComponents/TextField';
export { UploadWidget } from './editors/sharedComponents/UploadWidget';
export { default as DraggableList, SortableItem } from './generic/DraggableList';

// Editor utilities: key and case helpers, Markdown to OLX, durations as `hh:mm:ss`, and form validators.
export {
  camelizeKeys,
  convertMarkdownToXml,
  durationStringFromValue,
  keyStore,
  snakeCaseKeys,
  StrictDict,
} from './editors/utils';
export { optional as optionalValidator, useUrlValidator } from './editors/utils/validators';
export { isLibraryKey } from './generic/key-utils';
