# Learning Assistant Course App

### App ID: `org.openedx.frontend.app.authoring.learningAssistantCourseApp`

### Widget ID: `org.openedx.frontend.widget.authoring.learningAssistantCourseAppSettings.v1`

### Slot ID: `org.openedx.frontend.slot.authoring.courseAppSettings.v1`

The settings of the Learning Assistant, the course app the backend sends as `learning_assistant`: whether the course's text content is shared with OpenAI to power an in-course Learning Assistant. They open from the settings button on the course app's card, in the "Content permissions" section of the Pages & Resources page, at `pages-and-resources/learning_assistant/settings` under the course.

The settings are a widget in the [Course App Settings slot](../../slots/CourseAppSettingsSlot/README.md), and its role, `org.openedx.frontend.role.authoring.courseAppSettings.learning_assistant`, makes it the settings of the `learning_assistant` course app. Authoring ships the app but does not insert it: not every Open edX instance has this course app. Until a site adds it, the course app's card has no settings button. Its code loads the first time it shows, in a chunk of its own (`authoring-course-app-learning_assistant`). The app and its widget ID are exported from `@openedx/frontend-app-authoring/widgets` as `learningAssistantCourseApp` and `learningAssistantCourseAppWidgetId`.

## Examples

### Added settings

Add the following to your site config to show the Learning Assistant's settings, on a site whose backend has the `learning_assistant` course app. Its card on the Pages & Resources page then gets a settings button. The diff below is against a site config that already includes `authoringApp`.

```diff
 import { authoringApp } from '@openedx/frontend-app-authoring';
+import { learningAssistantCourseApp } from '@openedx/frontend-app-authoring/widgets';

 const siteConfig: SiteConfig = {
   // ...
   apps: [
     shellApp,
     headerApp,
     footerApp,
     authoringApp,
+    learningAssistantCourseApp,
   ],
 };
```

To take the settings out again, remove the app from the list: nothing else refers to it.
