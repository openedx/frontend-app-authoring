// Every slot Authoring offers: the type of the props its widgets receive. Neither the slot components nor their IDs
// are exported: a site names a slot by its ID, written as a string in a slot operation, as the slot's README shows.
// A widget's own slots (the course and library bars' menus) are exported by the widget, from the widgets subpath.

export type { AdditionalCoursePluginSlotProps } from './AdditionalCoursePluginSlot';
export type { AdditionalTranslationsComponentSlotProps } from './AdditionalTranslationsComponentSlot';
export {
  courseAuthoringOutlineSidebarSlotId,
  type CourseAuthoringOutlineSidebarSlotProps,
} from './CourseAuthoringOutlineSidebarSlot';
export {
  courseAuthoringUnitSidebarSlotId,
  type CourseAuthoringUnitSidebarSlotProps,
} from './CourseAuthoringUnitSidebarSlot';
export type { CourseFilesSlotProps } from './CourseFilesSlot';
export type { CourseOutlineHeaderActionsSlotProps } from './CourseOutlineHeaderActionsSlot';
export type { CourseOutlinePageAlertsSlotProps } from './CourseOutlinePageAlertsSlot';
export type { CourseOutlineSubsectionCardExtraActionsSlotProps } from './CourseOutlineSubsectionCardExtraActionsSlot';
export type { CourseOutlineUnitCardExtraActionsSlotProps } from './CourseOutlineUnitCardExtraActionsSlot';
export type { CourseUnitHeaderActionsSlotProps } from './CourseUnitHeaderActionsSlot';
export type { CourseVideosSlotProps } from './CourseVideosSlot';
export type { EditFileAlertsSlotProps } from './EditFileAlertsSlot';
export type { EditVideoAlertsSlotProps } from './EditVideoAlertsSlot';
export type { ImageAdditionalSettingsSlotProps } from './ImageAdditionalSettingsSlot';
export type { ImageSettingsModalSlotProps } from './ImageSettingsModalSlot';
export type { LegacyUnitSidebarSlotProps } from './LegacyUnitSidebarSlot';
export type { PageBannerSlotProps } from './PageBannerSlot';
