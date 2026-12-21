// Every slot Authoring offers. For each slot this exports the type of the props its widgets receive. Where a slot shows
// one widget per key (a block type, a course app ID), it also exports the helper that builds the key's role, and the
// type of the widgets' options if they have any. The slot components and their IDs are not exported. A site names a
// slot by its ID, written as a string in a slot operation, as the slot's README shows. A widget's own slots (the course
// and library bars' menus) are exported by that widget, from the widgets subpath.

export type { AdditionalCoursePluginSlotProps } from './AdditionalCoursePluginSlot';
export type { AdditionalTranslationsComponentSlotProps } from './AdditionalTranslationsComponentSlot';
// From modules that import none of the slot's code, so importing them stays cheap. The slot's component would also
// load the page's error alert.
export { courseAppSettingsRole } from './CourseAppSettingsSlot/slotId';
export type { CourseAppSettingsSlotProps } from './CourseAppSettingsSlot/types';
export type { CourseAuthoringOutlineSidebarSlotProps } from './CourseAuthoringOutlineSidebarSlot';
export type { CourseAuthoringUnitSidebarSlotProps } from './CourseAuthoringUnitSidebarSlot';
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
// From its light modules: the slot's component brings the default editor along.
export { xblockEditorRole } from './XBlockEditorSlot/slotId';
export type { XBlockEditorSlotProps, XBlockEditorWidgetOptions } from './XBlockEditorSlot/types';
