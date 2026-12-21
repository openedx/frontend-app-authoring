// The types the READMEs under src/ import from the package, one import per module: the index, or the widgets subpath.
// `npm run types` compiles this file against them, and `src/index.test.ts` holds these lists to the READMEs.
import type { CourseBarMenusSlotProps, LibraryBarMenusSlotProps } from '../widgets';
import type {
  AdditionalCoursePluginSlotProps,
  AdditionalTranslationsComponentSlotProps,
  CourseAuthoringOutlineSidebarSlotProps,
  CourseAuthoringUnitSidebarSlotProps,
  CourseFilesSlotProps,
  CourseOutlineHeaderActionsSlotProps,
  CourseOutlinePageAlertsSlotProps,
  CourseOutlineSubsectionCardExtraActionsSlotProps,
  CourseOutlineUnitCardExtraActionsSlotProps,
  CourseUnitHeaderActionsSlotProps,
  CourseVideosSlotProps,
  EditFileAlertsSlotProps,
  EditVideoAlertsSlotProps,
  ImageSettingsModalSlotProps,
  LegacyUnitSidebarSlotProps,
  PageBannerSlotProps,
  XBlockEditorSlotProps,
} from '../index';

export type ReadmeTypes = [
  AdditionalCoursePluginSlotProps,
  AdditionalTranslationsComponentSlotProps,
  CourseAuthoringOutlineSidebarSlotProps,
  CourseAuthoringUnitSidebarSlotProps,
  CourseFilesSlotProps,
  CourseOutlineHeaderActionsSlotProps,
  CourseOutlinePageAlertsSlotProps,
  CourseOutlineSubsectionCardExtraActionsSlotProps,
  CourseOutlineUnitCardExtraActionsSlotProps,
  CourseUnitHeaderActionsSlotProps,
  CourseVideosSlotProps,
  EditFileAlertsSlotProps,
  EditVideoAlertsSlotProps,
  ImageSettingsModalSlotProps,
  LegacyUnitSidebarSlotProps,
  PageBannerSlotProps,
  XBlockEditorSlotProps,
  CourseBarMenusSlotProps,
  LibraryBarMenusSlotProps,
];
