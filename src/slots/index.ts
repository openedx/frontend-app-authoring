// Every slot Authoring offers. For each slot this exports the type of the props its widgets receive. Where a slot shows
// one widget per key (a block type, a course app ID), it also exports the helper that builds the key's role, and the
// type of the widgets' options if they have any. The slot components and their IDs are not exported. A site names a
// slot by its ID, written as a string in a slot operation, as the slot's README shows. A widget's own slots (the course
// and library bars' menus) are exported by that widget, from the widgets subpath.

export type { AdditionalCoursePluginSlotProps } from './AdditionalCoursePluginSlot';
// From modules that import none of the slot's code, so importing them stays cheap. The slot's component would also
// load the page's error alert.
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
// From modules that import none of the slot's code, so importing them stays cheap. The slot's component would also
// load the default editor.
export { xblockEditorRole } from './XBlockEditorSlot/slotId';
export type { XBlockEditorSlotProps, XBlockEditorWidgetOptions } from './XBlockEditorSlot/types';
