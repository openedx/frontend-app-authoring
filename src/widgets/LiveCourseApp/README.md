# Live Course App

### App ID: `org.openedx.frontend.app.authoring.liveCourseApp`

### Widget ID: `org.openedx.frontend.widget.authoring.liveCourseAppSettings.v1`

### Slot ID: `org.openedx.frontend.slot.authoring.courseAppSettings.v1`

The settings of the live classes, the course app the backend sends as `live`: whether they are on, which video conferencing tool the course uses (Zoom, BigBlueButton, and others the backend offers), and that tool's LTI credentials or, for BigBlueButton, its plan. They open from the settings button on the course app's card on the Pages & Resources page, at `pages-and-resources/live/settings` under the course.

The settings are a widget in the [Course App Settings slot](../../slots/CourseAppSettingsSlot/README.md), and its role, `org.openedx.frontend.role.authoring.courseAppSettings.live`, makes it the settings of the `live` course app. Authoring inserts it by default (see `src/slots.tsx`). Its code loads the first time it shows, in a chunk of its own (`authoring-course-app-live`). The app and its widget ID are exported from `@openedx/frontend-app-authoring/widgets` as `liveCourseApp` and `liveCourseAppWidgetId`.

## Config

`BBB_LEARN_MORE_URL` is the "Learn more" link in the BigBlueButton settings. Without it, the link has no address. Authoring's app config keys are set on `authoringApp` or in `commonAppConfig`, and are listed in [docs/config.md](../../../docs/config.md).

## Examples

### Removed settings

Add the following to your site config to remove the live classes' settings. The course app's card on the Pages & Resources page then has no settings button, and `pages-and-resources/live/settings` shows the slot's alert that the settings could not be loaded. The course app itself is untouched: the backend still has it, enabled or not. The diff below is against a site config that already includes `authoringApp`.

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
+      appId: 'org.example.app.noLiveSettings',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.courseAppSettings.v1',
+          op: WidgetOperationTypes.REMOVE,
+          relatedId: 'org.openedx.frontend.widget.authoring.liveCourseAppSettings.v1',
+        },
+      ],
+    },
   ],
 };
```
