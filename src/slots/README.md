# Slots

The slots Authoring offers. Each has a directory here with its component, its README and its test. The README gives the slot's props, what it renders by default, and `site.config` examples.

Every slot's ID is exported from the package as a constant, with the type of the props its widgets receive. For the outline sidebar, for instance:

```ts
import {
  courseAuthoringOutlineSidebarSlotId,
  type CourseAuthoringOutlineSidebarSlotProps,
} from '@openedx/frontend-app-authoring';
```

All IDs share the prefix `org.openedx.frontend.slot.authoring.` and end in `.v1`. The tables give the part in between. See frontend-base's [ADR 0009](https://github.com/openedx/frontend-base/blob/main/docs/decisions/0009-slot-naming-and-lifecycle.rst) for slot naming and lifecycle, and [ADR 0011](https://github.com/openedx/frontend-base/blob/main/docs/decisions/0011-no-slot-wrapping-operation.rst) for what replaced the legacy `Wrap` operation.

## Course Outline page

| Slot                                                                                                    | ID                                  | Constant                                        |
| ------------------------------------------------------------------------------------------------------- | ----------------------------------- | ----------------------------------------------- |
| [Course Outline Header Actions](./CourseOutlineHeaderActionsSlot/README.md)                             | `outlineHeaderActions`              | `courseOutlineHeaderActionsSlotId`              |
| [Course Outline Page Alerts](./CourseOutlinePageAlertsSlot/README.md)                                   | `outlinePageAlerts`                 | `courseOutlinePageAlertsSlotId`                 |
| [Course Authoring Outline Sidebar](./CourseAuthoringOutlineSidebarSlot/README.md)                       | `outlineSidebar`                    | `courseAuthoringOutlineSidebarSlotId`           |
| [Course Outline Subsection Card Extra Actions](./CourseOutlineSubsectionCardExtraActionsSlot/README.md) | `outlineSubsectionCardExtraActions` | `courseOutlineSubsectionCardExtraActionsSlotId` |
| [Course Outline Unit Card Extra Actions](./CourseOutlineUnitCardExtraActionsSlot/README.md)             | `outlineUnitCardExtraActions`       | `courseOutlineUnitCardExtraActionsSlotId`       |

## Unit page

| Slot                                                                        | ID                  | Constant                           |
| --------------------------------------------------------------------------- | ------------------- | ---------------------------------- |
| [Course Unit Header Actions](./CourseUnitHeaderActionsSlot/README.md)       | `unitHeaderActions` | `courseUnitHeaderActionsSlotId`    |
| [Course Authoring Unit Sidebar](./CourseAuthoringUnitSidebarSlot/README.md) | `unitSidebar`       | `courseAuthoringUnitSidebarSlotId` |
| [Legacy Unit Sidebar](./LegacyUnitSidebarSlot/README.md)                    | `legacyUnitSidebar` | `legacyUnitSidebarSlotId`          |

## Files and Videos pages

| Slot                                                                                 | ID                                      | Constant                                |
| ------------------------------------------------------------------------------------ | --------------------------------------- | --------------------------------------- |
| [Edit File Alerts](./EditFileAlertsSlot/README.md)                                   | `editFileAlerts`                        | `editFileAlertsSlotId`                  |
| [Course Files](./CourseFilesSlot/README.md)                                          | `filesPageTable`                        | `courseFilesSlotId`                     |
| [Edit Video Alerts](./EditVideoAlertsSlot/README.md)                                 | `editVideoAlerts`                       | `editVideoAlertsSlotId`                 |
| [Course Videos](./CourseVideosSlot/README.md)                                        | `videosPageTable`                       | `courseVideosSlotId`                    |
| [Additional Translations Component](./AdditionalTranslationsComponentSlot/README.md) | `videoTranscriptAdditionalTranslations` | `additionalTranslationsComponentSlotId` |

## Pages & Resources page

| Slot                                                                              | ID                              | Constant                              |
| --------------------------------------------------------------------------------- | ------------------------------- | ------------------------------------- |
| [Additional Course Plugin](./AdditionalCoursePluginSlot/README.md)                | `additionalCoursePlugin`        | `additionalCoursePluginSlotId`        |
| [Additional Course Content Plugin](./AdditionalCourseContentPluginSlot/README.md) | `additionalCourseContentPlugin` | `additionalCourseContentPluginSlotId` |

## Schedule & Details page

| Slot                                      | ID                             | Constant           |
| ----------------------------------------- | ------------------------------ | ------------------ |
| [Page Banner](./PageBannerSlot/README.md) | `scheduleAndDetailsPageBanner` | `pageBannerSlotId` |

## Text editor

| Slot                                                                 | ID                        | Constant                        |
| -------------------------------------------------------------------- | ------------------------- | ------------------------------- |
| [Image Settings Modal](./ImageSettingsModalSlot/README.md)           | `imageSettingsModal`      | `imageSettingsModalSlotId`      |
| [Image Additional Settings](./ImageAdditionalSettingsSlot/README.md) | `imageAdditionalSettings` | `imageAdditionalSettingsSlotId` |
