# Open Response Assessments Course App

### App ID: `org.openedx.frontend.app.authoring.oraCourseApp`

### Widget ID: `org.openedx.frontend.widget.authoring.oraCourseAppSettings.v1`

### Slot ID: `org.openedx.frontend.slot.authoring.courseAppSettings.v1`

The settings of the open response assessments, the course app the backend sends as `ora_settings`: whether Flexible Peer Grading is on for every open response assessment in the course that uses peer grading. They open from the settings button on the course app's card on the Pages & Resources page, at `pages-and-resources/ora_settings/settings` under the course.

The settings are a widget in the [Course App Settings slot](../../slots/CourseAppSettingsSlot/README.md), and its role, `org.openedx.frontend.role.authoring.courseAppSettings.ora_settings`, makes it the settings of the `ora_settings` course app. Authoring inserts it by default (see `src/slots.tsx`). Its code loads the first time it shows, in a chunk of its own (`authoring-course-app-ora_settings`). The app and its widget ID are exported from `@openedx/frontend-app-authoring/widgets` as `oraCourseApp` and `oraCourseAppWidgetId`.

## Examples

### Removed settings

Add the following to your site config to remove the open response assessments' settings. The course app's card on the Pages & Resources page then has no settings button, and `pages-and-resources/ora_settings/settings` shows the slot's alert that the settings could not be loaded. The course app itself is untouched: the backend still has it, enabled or not. The diff below is against a site config that already includes `authoringApp`.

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
+      appId: 'org.example.app.noOraSettings',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.courseAppSettings.v1',
+          op: WidgetOperationTypes.REMOVE,
+          relatedId: 'org.openedx.frontend.widget.authoring.oraCourseAppSettings.v1',
+        },
+      ],
+    },
   ],
 };
```
