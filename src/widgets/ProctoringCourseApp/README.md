# Proctoring Course App

### App ID: `org.openedx.frontend.app.authoring.proctoringCourseApp`

### Widget ID: `org.openedx.frontend.widget.authoring.proctoringCourseAppSettings.v1`

### Slot ID: `org.openedx.frontend.slot.authoring.courseAppSettings.v1`

The settings of the proctored exams, the course app the backend sends as `proctoring`: whether they are on, the proctoring provider, and the escalation email for providers that need one. They open from the settings button on the course app's card on the Pages & Resources page, at `pages-and-resources/proctoring/settings` under the course.

The settings are a widget in the [Course App Settings slot](../../slots/CourseAppSettingsSlot/README.md), and its role, `org.openedx.frontend.role.authoring.courseAppSettings.proctoring`, makes it the settings of the `proctoring` course app. Authoring inserts it by default (see `src/slots.tsx`). Its code loads the first time it shows, in a chunk of its own (`authoring-course-app-proctoring`). The app and its widget ID are exported from `@openedx/frontend-app-authoring/widgets` as `proctoringCourseApp` and `proctoringCourseAppWidgetId`.

## Config

`EXAMS_BASE_URL` is the exams service's base URL: with it set, the settings also read and save the course's configuration there, and offer the exams service's LTI providers where the platform allows external ones. `SUPPORT_URL` is the help link in the alert shown when saving fails or is not allowed. Authoring's app config keys are set on `authoringApp` or in `commonAppConfig`, and are listed in [docs/config.md](../../../docs/config.md).

## Examples

### Removed settings

Add the following to your site config to remove the proctored exams' settings. The course app's card on the Pages & Resources page then has no settings button, and `pages-and-resources/proctoring/settings` shows the slot's alert that the settings could not be loaded. The course app itself is untouched: the backend still has it, enabled or not. The diff below is against a site config that already includes `authoringApp`.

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
+      appId: 'org.example.app.noProctoringSettings',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.courseAppSettings.v1',
+          op: WidgetOperationTypes.REMOVE,
+          relatedId: 'org.openedx.frontend.widget.authoring.proctoringCourseAppSettings.v1',
+        },
+      ],
+    },
   ],
 };
```
