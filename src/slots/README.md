# Slots

The slots Authoring offers. Each has a directory here with its component, its README and its test. The README gives the slot's props, what it renders by default, and `site.config` examples.

A slot operation names its slot by its ID, written as a string. The package exports the type of the props each slot's widgets receive. For the outline sidebar, for instance:

```ts
import type { OutlineSidebarSlotProps } from '@openedx/frontend-app-authoring';
```

All IDs share the prefix `org.openedx.frontend.slot.authoring.` and end in `.v1`. See frontend-base's [ADR 0009](https://github.com/openedx/frontend-base/blob/main/docs/decisions/0009-slot-naming-and-lifecycle.rst) for slot naming and lifecycle, and [ADR 0011](https://github.com/openedx/frontend-base/blob/main/docs/decisions/0011-no-slot-wrapping-operation.rst) for what replaced the legacy `Wrap` operation.

## Course Outline page

| Slot                                                                                       | ID                                                                         |
| ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| [Outline Header Actions](./OutlineHeaderActionsSlot/README.md)                             | `org.openedx.frontend.slot.authoring.outlineHeaderActions.v1`              |
| [Outline Page Alerts](./OutlinePageAlertsSlot/README.md)                                   | `org.openedx.frontend.slot.authoring.outlinePageAlerts.v1`                 |
| [Outline Sidebar](./OutlineSidebarSlot/README.md)                                          | `org.openedx.frontend.slot.authoring.outlineSidebar.v1`                    |
| [Outline Subsection Card Extra Actions](./OutlineSubsectionCardExtraActionsSlot/README.md) | `org.openedx.frontend.slot.authoring.outlineSubsectionCardExtraActions.v1` |
| [Outline Unit Card Extra Actions](./OutlineUnitCardExtraActionsSlot/README.md)             | `org.openedx.frontend.slot.authoring.outlineUnitCardExtraActions.v1`       |

## Unit page

| Slot                                                     | ID                                                         |
| -------------------------------------------------------- | ---------------------------------------------------------- |
| [Unit Header Actions](./UnitHeaderActionsSlot/README.md) | `org.openedx.frontend.slot.authoring.unitHeaderActions.v1` |
| [Unit Sidebar](./UnitSidebarSlot/README.md)              | `org.openedx.frontend.slot.authoring.unitSidebar.v1`       |
| [Legacy Unit Sidebar](./LegacyUnitSidebarSlot/README.md) | `org.openedx.frontend.slot.authoring.legacyUnitSidebar.v1` |

## Files and Videos pages

| Slot                                                                                              | ID                                                                             |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| [Edit File Alerts](./EditFileAlertsSlot/README.md)                                                | `org.openedx.frontend.slot.authoring.editFileAlerts.v1`                        |
| [Files Page Table](./FilesPageTableSlot/README.md)                                                | `org.openedx.frontend.slot.authoring.filesPageTable.v1`                        |
| [Edit Video Alerts](./EditVideoAlertsSlot/README.md)                                              | `org.openedx.frontend.slot.authoring.editVideoAlerts.v1`                       |
| [Videos Page Table](./VideosPageTableSlot/README.md)                                              | `org.openedx.frontend.slot.authoring.videosPageTable.v1`                       |
| [Video Transcript Additional Translations](./VideoTranscriptAdditionalTranslationsSlot/README.md) | `org.openedx.frontend.slot.authoring.videoTranscriptAdditionalTranslations.v1` |

## Pages & Resources page

| Slot                                                               | ID                                                              |
| ------------------------------------------------------------------ | --------------------------------------------------------------- |
| [Additional Course Plugin](./AdditionalCoursePluginSlot/README.md) | `org.openedx.frontend.slot.authoring.additionalCoursePlugin.v1` |
| [Course App Settings](./CourseAppSettingsSlot/README.md)           | `org.openedx.frontend.slot.authoring.courseAppSettings.v1`      |

## Schedule & Details page

| Slot                                                                           | ID                                                                    |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| [Schedule & Details Page Banner](./ScheduleAndDetailsPageBannerSlot/README.md) | `org.openedx.frontend.slot.authoring.scheduleAndDetailsPageBanner.v1` |

## Text editor

| Slot                                                                 | ID                                                               |
| -------------------------------------------------------------------- | ---------------------------------------------------------------- |
| [Image Settings Modal](./ImageSettingsModalSlot/README.md)           | `org.openedx.frontend.slot.authoring.imageSettingsModal.v1`      |
| [Image Additional Settings](./ImageAdditionalSettingsSlot/README.md) | `org.openedx.frontend.slot.authoring.imageAdditionalSettings.v1` |

## Editors

| Slot                                          | ID                                                    |
| --------------------------------------------- | ----------------------------------------------------- |
| [XBlock Editor](./XBlockEditorSlot/README.md) | `org.openedx.frontend.slot.authoring.xblockEditor.v1` |

## Course and library bars

These slots belong to the bars, and live with them in `src/widgets/CourseBar/` and `src/widgets/LibraryBar/`. Their props types are exported from the package's widgets subpath, not from its root:

```ts
import type { CourseBarMenusSlotProps, LibraryBarMenusSlotProps } from '@openedx/frontend-app-authoring/widgets';
```

| Slot                                                                                          | ID                                                               |
| --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| [Course Bar Menus](../widgets/CourseBar/slots/CourseBarMenusSlot/README.md)                   | `org.openedx.frontend.slot.authoring.courseBar.menus.v1`         |
| [Course Bar Content Menu](../widgets/CourseBar/slots/CourseBarContentMenuSlot/README.md)      | `org.openedx.frontend.slot.authoring.courseBar.contentMenu.v1`   |
| [Course Bar Settings Menu](../widgets/CourseBar/slots/CourseBarSettingsMenuSlot/README.md)    | `org.openedx.frontend.slot.authoring.courseBar.settingsMenu.v1`  |
| [Course Bar Tools Menu](../widgets/CourseBar/slots/CourseBarToolsMenuSlot/README.md)          | `org.openedx.frontend.slot.authoring.courseBar.toolsMenu.v1`     |
| [Library Bar Menus](../widgets/LibraryBar/slots/LibraryBarMenusSlot/README.md)                | `org.openedx.frontend.slot.authoring.libraryBar.menus.v1`        |
| [Library Bar Settings Menu](../widgets/LibraryBar/slots/LibraryBarSettingsMenuSlot/README.md) | `org.openedx.frontend.slot.authoring.libraryBar.settingsMenu.v1` |
| [Library Bar Tools Menu](../widgets/LibraryBar/slots/LibraryBarToolsMenuSlot/README.md)       | `org.openedx.frontend.slot.authoring.libraryBar.toolsMenu.v1`    |
