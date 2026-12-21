# Wiki Course App

### App ID: `org.openedx.frontend.app.authoring.wikiCourseApp`

### Widget ID: `org.openedx.frontend.widget.authoring.wikiCourseAppSettings.v1`

### Slot ID: `org.openedx.frontend.slot.authoring.courseAppSettings.v1`

The settings of the wiki, the course app the backend sends as `wiki`: whether it is on, and whether any registered user may read it. They open from the settings button on the course app's card on the Pages & Resources page, at `pages-and-resources/wiki/settings` under the course.

The settings are a widget in the [Course App Settings slot](../../slots/CourseAppSettingsSlot/README.md), and its role, `org.openedx.frontend.role.authoring.courseAppSettings.wiki`, makes it the settings of the `wiki` course app. Authoring inserts it by default (see `src/slots.tsx`). Its code loads the first time it shows, in a chunk of its own (`authoring-course-app-wiki`). The app and its widget ID are exported from `@openedx/frontend-app-authoring/widgets` as `wikiCourseApp` and `wikiCourseAppWidgetId`.

## Examples

### Removed settings

Add the following to your site config to remove the wiki's settings. The course app's card on the Pages & Resources page then has no settings button, and `pages-and-resources/wiki/settings` shows the slot's alert that the settings could not be loaded. The course app itself is untouched: the backend still has it, enabled or not. The diff below is against a site config that already includes `authoringApp`.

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
+      appId: 'org.example.app.noWikiSettings',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.courseAppSettings.v1',
+          op: WidgetOperationTypes.REMOVE,
+          relatedId: 'org.openedx.frontend.widget.authoring.wikiCourseAppSettings.v1',
+        },
+      ],
+    },
   ],
 };
```
