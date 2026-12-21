# Teams Course App

### App ID: `org.openedx.frontend.app.authoring.teamsCourseApp`

### Widget ID: `org.openedx.frontend.widget.authoring.teamsCourseAppSettings.v1`

### Slot ID: `org.openedx.frontend.slot.authoring.courseAppSettings.v1`

The settings of the teams, the course app the backend sends as `teams`: whether they are on, the largest team size, and the groups learners create or join teams in, each with its own type. They open from the settings button on the course app's card on the Pages & Resources page, at `pages-and-resources/teams/settings` under the course.

The settings are a widget in the [Course App Settings slot](../../slots/CourseAppSettingsSlot/README.md), and its role, `org.openedx.frontend.role.authoring.courseAppSettings.teams`, makes it the settings of the `teams` course app. Authoring inserts it by default (see `src/slots.tsx`). Its code loads the first time it shows, in a chunk of its own (`authoring-course-app-teams`). The app and its widget ID are exported from `@openedx/frontend-app-authoring/widgets` as `teamsCourseApp` and `teamsCourseAppWidgetId`.

## Config

`ENABLE_OPEN_MANAGED_TEAM_TYPE` adds "Open managed" to the group types a group may have. It is off by default. Authoring's app config keys are set on `authoringApp` or in `commonAppConfig`, and are listed in [docs/config.md](../../../docs/config.md).

## Examples

### Removed settings

Add the following to your site config to remove the teams' settings. The course app's card on the Pages & Resources page then has no settings button, and `pages-and-resources/teams/settings` shows the slot's alert that the settings could not be loaded. The course app itself is untouched: the backend still has it, enabled or not. The diff below is against a site config that already includes `authoringApp`.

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
+      appId: 'org.example.app.noTeamsSettings',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.courseAppSettings.v1',
+          op: WidgetOperationTypes.REMOVE,
+          relatedId: 'org.openedx.frontend.widget.authoring.teamsCourseAppSettings.v1',
+        },
+      ],
+    },
   ],
 };
```
