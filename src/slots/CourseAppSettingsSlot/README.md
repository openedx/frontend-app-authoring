# Course App Settings Slot

### Slot ID: `org.openedx.frontend.slot.authoring.courseAppSettings.v1`

### Slot Props

- `courseAppId: string` - the course app's ID, as the backend sends it and as the route has it (`<appId>` below): `calculator`, `ora_settings`, ...
- `courseId: string` - the key of the course whose app it is.
- `onClose: () => void` - call it to close the settings: it goes back to the Pages & Resources page.

## Description

This slot holds a course app's settings, at `pages-and-resources/<appId>/settings` under a course, where the settings button on the course app's card on the Pages & Resources page leads. It renders inside the page, so a widget can read what the page provides: the course's context (`useCourseAuthoringContext()`) and the page's (`PagesAndResourcesContext`). Only users who may change the course's pages and resources get there: others are sent back to the page.

Each course app's settings are a widget, and its role says which course app they are for: `org.openedx.frontend.role.authoring.courseAppSettings.<courseAppId>`, which `courseAppSettingsRole(courseAppId)` builds.

The slot's layout shows the widget with the role for `courseAppId`. When several widgets have it, it shows the last one only: a site's operations come after its apps', so a widget a site appends with the role of a built-in course app's settings takes over from them. With none, it shows the default content (widget ID `defaultContent`): an alert that the settings could not be loaded.

Authoring's course apps' settings:

| Course app ID        | Widget ID                                                                     | Inserted by default | README                                                                    |
| -------------------- | ----------------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------- |
| `calculator`         | `org.openedx.frontend.widget.authoring.calculatorCourseAppSettings.v1`        | yes                 | [Calculator](../../widgets/CalculatorCourseApp/README.md)                 |
| `dates`              | `org.openedx.frontend.widget.authoring.datesCourseAppSettings.v1`             | yes                 | [Dates](../../widgets/DatesCourseApp/README.md)                           |
| `discussion`         | `org.openedx.frontend.widget.authoring.discussionsCourseAppSettings.v1`       | yes                 | [Discussions](../../widgets/DiscussionsCourseApp/README.md)               |
| `edxnotes`           | `org.openedx.frontend.widget.authoring.edxNotesCourseAppSettings.v1`          | yes                 | [Notes](../../widgets/EdxNotesCourseApp/README.md)                        |
| `live`               | `org.openedx.frontend.widget.authoring.liveCourseAppSettings.v1`              | yes                 | [Live](../../widgets/LiveCourseApp/README.md)                             |
| `ora_settings`       | `org.openedx.frontend.widget.authoring.oraCourseAppSettings.v1`               | yes                 | [Open Response Assessments](../../widgets/OraCourseApp/README.md)         |
| `proctoring`         | `org.openedx.frontend.widget.authoring.proctoringCourseAppSettings.v1`        | yes                 | [Proctoring](../../widgets/ProctoringCourseApp/README.md)                 |
| `progress`           | `org.openedx.frontend.widget.authoring.progressCourseAppSettings.v1`          | yes                 | [Progress](../../widgets/ProgressCourseApp/README.md)                     |
| `teams`              | `org.openedx.frontend.widget.authoring.teamsCourseAppSettings.v1`             | yes                 | [Teams](../../widgets/TeamsCourseApp/README.md)                           |
| `wiki`               | `org.openedx.frontend.widget.authoring.wikiCourseAppSettings.v1`              | yes                 | [Wiki](../../widgets/WikiCourseApp/README.md)                             |
| `learning_assistant` | `org.openedx.frontend.widget.authoring.learningAssistantCourseAppSettings.v1` | no                  | [Learning Assistant](../../widgets/LearningAssistantCourseApp/README.md)  |
| `xpert_unit_summary` | `org.openedx.frontend.widget.authoring.xpertUnitSummaryCourseAppSettings.v1`  | no                  | [Xpert Unit Summaries](../../widgets/XpertUnitSummaryCourseApp/README.md) |

The two that are not inserted ship with Authoring for the sites whose backend has those course apps: their READMEs say how a site adds them. The [Calculator](../../widgets/CalculatorCourseApp/README.md) README also has a fuller example of settings for a course app of your own.

A course app's card on the Pages & Resources page shows its settings button only while a widget with the course app's role is here. So removing a built-in course app's settings widget is all it takes to take its settings button away. The exceptions are the textbooks and custom pages, whose cards link to pages of their own.

To change how the settings are picked, replace the slot's layout: the replacement receives the widgets (`useWidgets()`, with `byRole()` or `byId()` to pick one) and the slot's props (`useSlotContext()`). To replace the default content, replace the `defaultContent` widget with one under the same ID.

## Examples

### Removed settings

Add the following to your site config to remove the calculator's settings. The calculator's card then has no settings button. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';

 import { authoringApp } from '@openedx/frontend-app-authoring';

 const siteConfig: SiteConfig = {
   // ...
   apps: [
     shellApp,
     headerApp,
     footerApp,
     authoringApp,
+    {
+      appId: 'org.example.app.noCalculatorSettings',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.courseAppSettings.v1',
+          op: WidgetOperationTypes.REMOVE,
+          relatedId: 'org.openedx.frontend.widget.authoring.calculatorCourseAppSettings.v1',
+        },
+      ],
+    },
   ],
 };
```

### Replaced settings

Replace the calculator's settings with your own, built as the ones in the next example. The replacement gets the role of the course app it is for: without it, the slot would not show it for `calculator`, and the calculator's card would have no settings button. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
-import { authoringApp } from '@openedx/frontend-app-authoring';
+import {
+  EnvironmentTypes, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';
+import { authoringApp, courseAppSettingsRole } from '@openedx/frontend-app-authoring';
+
+import MyCalculatorSettings from './MyCalculatorSettings';

 const siteConfig: SiteConfig = {
   // ...
   apps: [
     shellApp,
     headerApp,
     footerApp,
     authoringApp,
+    {
+      appId: 'org.example.app.myCalculatorSettings',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.courseAppSettings.v1',
+          op: WidgetOperationTypes.REPLACE,
+          relatedId: 'org.openedx.frontend.widget.authoring.calculatorCourseAppSettings.v1',
+          id: 'org.example.widget.myCalculatorSettings',
+          role: courseAppSettingsRole('calculator'),
+          component: MyCalculatorSettings,
+        },
+      ],
+    },
   ],
 };
```

A `REPLACE` does not carry over the replaced widget's role: the replacement sets its own. To load the replacement's code only when it first shows, add it with `courseAppSettingsApp()` instead, as the next example does: the slot shows the last widget with the role, so it takes over from the calculator's settings, which you may then remove as the first example does.

### Settings for a course app of your own

Show the settings of a course app the backend sends as `my_course_app`. The settings get the slot's props, and call `onClose` when they are done. Put them in a module of their own:

```tsx
// MyCourseAppSettings.tsx
import type { CourseAppSettingsSlotProps } from '@openedx/frontend-app-authoring';

const MyCourseAppSettings = ({ courseId, onClose }: CourseAppSettingsSlotProps) => (
  <div role="dialog" aria-label="My course app settings">
    <p>Settings of my course app in {courseId}</p>
    <button type="button" onClick={onClose}>Close</button>
  </div>
);

export default MyCourseAppSettings;
```

Then add its app to your site config. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { authoringApp } from '@openedx/frontend-app-authoring';
+import { authoringApp, courseAppSettingsApp } from '@openedx/frontend-app-authoring';

 const siteConfig: SiteConfig = {
   // ...
   apps: [
     shellApp,
     headerApp,
     footerApp,
     authoringApp,
+    courseAppSettingsApp({
+      appId: 'org.example.app.myCourseApp',
+      widgetId: 'org.example.widget.myCourseAppSettings',
+      courseAppId: 'my_course_app',
+      load: () => import('./MyCourseAppSettings'),
+    }),
   ],
 };
```

`courseAppSettingsApp()` builds the app as Authoring builds its own course apps' settings: it adds the widget to this slot with the course app's role, `courseAppSettingsRole('my_course_app')`. A site may also write that out by hand, as a slot operation. The settings' code loads only when they first show, in a chunk of their own. If it fails to load, the slot's alert shows in its place, and opening the settings again tries again.
