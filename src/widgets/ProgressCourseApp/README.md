# Progress Course App

### App ID: `org.openedx.frontend.app.authoring.progressCourseApp`

### Widget ID: `org.openedx.frontend.widget.authoring.progressCourseAppSettings.v1`

### Slot ID: `org.openedx.frontend.slot.authoring.courseAppSettings.v1`

The settings of the progress tab, the course app the backend sends as `progress`: whether the tab shows, and, where the site turns it on, whether it shows the progress graph. They open from the settings button on the course app's card on the Pages & Resources page, at `pages-and-resources/progress/settings` under the course.

The settings are a widget in the [Course App Settings slot](../../slots/CourseAppSettingsSlot/README.md), and its role, `org.openedx.frontend.role.authoring.courseAppSettings.progress`, makes it the settings of the `progress` course app. Authoring inserts it by default (see `src/slots.tsx`). Its code loads the first time it shows, in a chunk of its own (`authoring-course-app-progress`). The app and its widget ID are exported from `@openedx/frontend-app-authoring/widgets` as `progressCourseApp` and `progressCourseAppWidgetId`.

## Config

`ENABLE_PROGRESS_GRAPH_SETTINGS` shows the progress graph setting. It is off by default. Authoring's app config keys are set on `authoringApp` or in `commonAppConfig`, and are listed in [docs/config.md](../../../docs/config.md).

## Examples

### Removed settings

Add the following to your site config to remove the progress tab's settings. The course app's card on the Pages & Resources page then has no settings button, and `pages-and-resources/progress/settings` shows the slot's alert that the settings could not be loaded. The course app itself is untouched: the backend still has it, enabled or not. The diff below is against a site config that already includes `authoringApp`.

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
+      appId: 'org.example.app.noProgressSettings',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.courseAppSettings.v1',
+          op: WidgetOperationTypes.REMOVE,
+          relatedId: 'org.openedx.frontend.widget.authoring.progressCourseAppSettings.v1',
+        },
+      ],
+    },
   ],
 };
```
