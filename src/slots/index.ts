// Every slot Authoring offers: the type of the props its widgets receive, and, where a slot shows one widget for a key
// (a block type, a course app ID), the helper that builds the key's role, and the type of the widgets' options where
// they have some. Neither the slot components nor their IDs are exported: a site names a slot by its ID, written as a
// string in a slot operation, as the slot's README shows. A widget's own slots (the course and library bars' menus)
// are exported by the widget, from the widgets subpath.

export type { AdditionalCoursePluginSlotProps } from './AdditionalCoursePluginSlot';
// From its light modules: the slot's component brings the page's error alert along.
export { courseAppSettingsRole } from './CourseAppSettingsSlot/slotId';
export type { CourseAppSettingsSlotProps } from './CourseAppSettingsSlot/types';
export type { EditFileAlertsSlotProps } from './EditFileAlertsSlot';
export type { EditVideoAlertsSlotProps } from './EditVideoAlertsSlot';
export type { FilesPageTableSlotProps } from './FilesPageTableSlot';
export type { ImageAdditionalSettingsSlotProps } from './ImageAdditionalSettingsSlot';
export type { ImageSettingsModalSlotProps } from './ImageSettingsModalSlot';
export type { LegacyUnitSidebarSlotProps } from './LegacyUnitSidebarSlot';
export type { OutlineHeaderActionsSlotProps } from './OutlineHeaderActionsSlot';
export type { OutlinePageAlertsSlotProps } from './OutlinePageAlertsSlot';
export type { OutlineSidebarSlotProps } from './OutlineSidebarSlot';
export type { OutlineSubsectionCardExtraActionsSlotProps } from './OutlineSubsectionCardExtraActionsSlot';
export type { OutlineUnitCardExtraActionsSlotProps } from './OutlineUnitCardExtraActionsSlot';
export type { ScheduleAndDetailsPageBannerSlotProps } from './ScheduleAndDetailsPageBannerSlot';
export type { UnitHeaderActionsSlotProps } from './UnitHeaderActionsSlot';
export type { UnitSidebarSlotProps } from './UnitSidebarSlot';
export type { VideosPageTableSlotProps } from './VideosPageTableSlot';
export type { VideoTranscriptAdditionalTranslationsSlotProps } from './VideoTranscriptAdditionalTranslationsSlot';
// From its light modules: the slot's component brings the default editor along.
export { xblockEditorRole } from './XBlockEditorSlot/slotId';
export type { XBlockEditorSlotProps, XBlockEditorWidgetOptions } from './XBlockEditorSlot/types';
