# Xpert Unit Summaries Course App

### App ID: `org.openedx.frontend.app.authoring.xpertUnitSummaryCourseApp`

### Widget ID: `org.openedx.frontend.widget.authoring.xpertUnitSummaryCourseAppSettings.v1`

### Slot ID: `org.openedx.frontend.slot.authoring.courseAppSettings.v1`

The settings of the Xpert unit summaries, the course app the backend sends as `xpert_unit_summary`: whether AI-generated summaries of the course's units are on, and whether every unit gets them, which resets any choice made unit by unit. They open from the settings button on the course app's card, in the "Content permissions" section of the Pages & Resources page, at `pages-and-resources/xpert_unit_summary/settings` under the course. Unlike the other course apps' settings, they go back to the page by themselves when closed, without calling `onClose`.

The settings are a widget in the [Course App Settings slot](../../slots/CourseAppSettingsSlot/README.md), and its role, `org.openedx.frontend.role.authoring.courseAppSettings.xpert_unit_summary`, makes it the settings of the `xpert_unit_summary` course app. Authoring ships the app but does not insert it: not every Open edX instance has this course app. Until a site adds it, the course app's card has no settings button. Its code loads the first time it shows, in a chunk of its own (`authoring-course-app-xpert_unit_summary`). The app and its widget ID are exported from `@openedx/frontend-app-authoring/widgets` as `xpertUnitSummaryCourseApp` and `xpertUnitSummaryCourseAppWidgetId`.

## Examples

### Added settings

Add the following to your site config to show the Xpert unit summaries' settings, on a site whose backend has the `xpert_unit_summary` course app. Its card on the Pages & Resources page then gets a settings button. The diff below is against a site config that already includes `authoringApp`.

```diff
 import { authoringApp } from '@openedx/frontend-app-authoring';
+import { xpertUnitSummaryCourseApp } from '@openedx/frontend-app-authoring/widgets';

 const siteConfig: SiteConfig = {
   // ...
   apps: [
     shellApp,
     headerApp,
     footerApp,
     authoringApp,
+    xpertUnitSummaryCourseApp,
   ],
 };
```

To take the settings out again, remove the app from the list: nothing else refers to it.
