# Discussions Course App

### App ID: `org.openedx.frontend.app.authoring.discussionsCourseApp`

### Widget ID: `org.openedx.frontend.widget.authoring.discussionsCourseAppSettings.v1`

### Slot ID: `org.openedx.frontend.slot.authoring.courseAppSettings.v1`

The settings of the course's discussions, the course app the backend sends as `discussion`. They cover every discussion provider the backend offers: the Open edX forum, and the LTI tools (Piazza, Ed Discussion, InScribe, Yellowdig, Discourse, and others). They open from the settings button on the course app's card on the Pages & Resources page, at `pages-and-resources/discussion/settings` under the course.

The settings are a two-step wizard. The first step lists the providers, with a table of the features each supports, and a switch that hides the course's discussion tab. The second step is the chosen provider's settings form: the forum's topics, posting restrictions, cohorts and anonymous posting, or an LTI tool's credentials. The step is in the address, so that the browser's Back and Forward move between the steps, a reload stays on the step, and a step can be linked to: the `provider` search param names the provider whose form shows (`pages-and-resources/discussion/settings?provider=piazza`), and without it the list shows. Saving makes the provider the course's, and closes the settings.

The settings used to have addresses of their own, and Authoring still sends them to the ones above: `pages-and-resources/discussion` to the list, and `pages-and-resources/discussion/configure/<provider>` to that provider's form.

The settings are a widget in the [Course App Settings slot](../../slots/CourseAppSettingsSlot/README.md), and its role, `org.openedx.frontend.role.authoring.courseAppSettings.discussion`, makes it the settings of the `discussion` course app. Authoring inserts it by default (see `src/slots.tsx`). Its code loads the first time it shows, in a chunk of its own (`authoring-course-app-discussion`). The app and its widget ID are exported from `@openedx/frontend-app-authoring/widgets` as `discussionsCourseApp` and `discussionsCourseAppWidgetId`.

These settings only configure the discussions. Learners see them in the discussions app of the site ([frontend-app-discussions](https://github.com/openedx/frontend-app-discussions)) or in the LTI tool.

## Examples

### Removed settings

Add the following to your site config to remove the discussions' settings. The course app's card on the Pages & Resources page then has no settings button, and `pages-and-resources/discussion/settings` shows the slot's alert that the settings could not be loaded. The course app itself is untouched: the backend still has it, enabled or not, with the provider it had. The diff below is against a site config that already includes `authoringApp`.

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
+      appId: 'org.example.app.noDiscussionsSettings',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.courseAppSettings.v1',
+          op: WidgetOperationTypes.REMOVE,
+          relatedId: 'org.openedx.frontend.widget.authoring.discussionsCourseAppSettings.v1',
+        },
+      ],
+    },
   ],
 };
```

### Replaced settings

An app listed after `authoringApp` that adds settings for `discussion` takes the discussions' settings over, as the [Calculator](../CalculatorCourseApp/README.md) README shows for a course app of your own: the slot shows the last widget with the course app's role. Its settings get the slot's props (`courseAppId`, `courseId` and `onClose`), and replace the whole wizard, for every provider. The diff below is against a site config that already includes `authoringApp`.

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
+      appId: 'org.example.app.myDiscussionsSettings',
+      widgetId: 'org.example.widget.myDiscussionsSettings',
+      courseAppId: 'discussion',
+      load: () => import('./MyDiscussionsSettings'),
+    }),
   ],
 };
```

Authoring's own widget stays in the slot, but the card's settings button and `pages-and-resources/discussion/settings` show yours. Authoring's old discussions addresses still lead there, with the `provider` search param that yours may read or ignore.
