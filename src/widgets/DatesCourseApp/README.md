# Dates Course App

### App ID: `org.openedx.frontend.app.authoring.datesCourseApp`

### Widget ID: `org.openedx.frontend.widget.authoring.datesCourseAppSettings.v1`

### Slot ID: `org.openedx.frontend.slot.authoring.courseAppSettings.v1`

The settings of the dates, the course app the backend sends as `dates`: whether the Dates tab shows in the course's navigation, where learners see the course's important dates. They open from the settings button on the course app's card on the Pages & Resources page, at `pages-and-resources/dates/settings` under the course.

The settings are a widget in the [Course App Settings slot](../../slots/CourseAppSettingsSlot/README.md), and its role, `org.openedx.frontend.role.authoring.courseAppSettings.dates`, makes it the settings of the `dates` course app. Authoring inserts it by default (see `src/slots.tsx`). Its code loads the first time it shows, in a chunk of its own (`authoring-course-app-dates`). The app and its widget ID are exported from `@openedx/frontend-app-authoring/widgets` as `datesCourseApp` and `datesCourseAppWidgetId`.

## Examples

### Removed settings

Add the following to your site config to remove the dates' settings. The course app's card on the Pages & Resources page then has no settings button, and `pages-and-resources/dates/settings` shows the slot's alert that the settings could not be loaded. The course app itself is untouched: the backend still has it, enabled or not. The diff below is against a site config that already includes `authoringApp`.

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
+      appId: 'org.example.app.noDatesSettings',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.courseAppSettings.v1',
+          op: WidgetOperationTypes.REMOVE,
+          relatedId: 'org.openedx.frontend.widget.authoring.datesCourseAppSettings.v1',
+        },
+      ],
+    },
   ],
 };
```
