# Calculator Course App

### App ID: `org.openedx.frontend.app.authoring.calculatorCourseApp`

### Widget ID: `org.openedx.frontend.widget.authoring.calculatorCourseAppSettings.v1`

### Slot ID: `org.openedx.frontend.slot.authoring.courseAppSettings.v1`

The settings of the calculator, the course app the backend sends as `calculator`: whether the calculator shows on the course's pages. They open from the settings button on the course app's card on the Pages & Resources page, at `pages-and-resources/calculator/settings` under the course.

The settings are a widget in the [Course App Settings slot](../../slots/CourseAppSettingsSlot/README.md), and its role, `org.openedx.frontend.role.authoring.courseAppSettings.calculator`, makes it the settings of the `calculator` course app. Authoring inserts it by default (see `src/slots.tsx`). Its code loads the first time it shows, in a chunk of its own (`authoring-course-app-calculator`). The app and its widget ID are exported from `@openedx/frontend-app-authoring/widgets` as `calculatorCourseApp` and `calculatorCourseAppWidgetId`.

It is the smallest of Authoring's course apps, and the model for the settings of a course app of your own: the second example below follows it.

## Examples

### Removed settings

Add the following to your site config to remove the calculator's settings. The course app's card on the Pages & Resources page then has no settings button, and `pages-and-resources/calculator/settings` shows the slot's alert that the settings could not be loaded. The course app itself is untouched: the backend still has it, enabled or not. The diff below is against a site config that already includes `authoringApp`.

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
+      appId: 'org.example.app.noCalculatorSettings',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.courseAppSettings.v1',
+          op: WidgetOperationTypes.REMOVE,
+          relatedId: 'org.openedx.frontend.widget.authoring.calculatorCourseAppSettings.v1',
+        },
+      ],
+    },
   ],
 };
```

### Settings for a course app of your own

A course app is a plugin of the platform (an `openedx.course_app` entry point), so the backend lists it on the Pages & Resources page with the built-in ones. Say yours has the ID `flashcards`. Its card shows a settings button once the Course App Settings slot has a widget with its role, `courseAppSettingsRole('flashcards')`, as below.

The settings, in a module of their own. They get the slot's props: `courseAppId` (here `flashcards`), `courseId` and `onClose`. `AppSettingsModal` is the modal Authoring's course apps use: it reads the course app from the page, turns it on or off through the backend when saved, and closes by calling `onClose`. Settings of the course app's own go in its `children`, a function of the form's state, with their initial values and validation in `initialValues` and `validationSchema` (a [Yup](https://github.com/jquense/yup) shape per field):

```tsx
// FlashcardsSettings.tsx
import { AppSettingsModal, type CourseAppSettingsSlotProps } from '@openedx/frontend-app-authoring';

const FlashcardsSettings = ({ courseAppId, onClose }: CourseAppSettingsSlotProps) => (
  <AppSettingsModal
    appId={courseAppId}
    title="Configure flashcards"
    enableAppLabel="Flashcards"
    enableAppHelp="Learners can review the course's key terms as flashcards."
    learnMoreText="Learn more about flashcards"
    initialValues={{}}
    validationSchema={{}}
    onClose={onClose}
  />
);

export default FlashcardsSettings;
```

Its app, in your site config. The diff below is against a site config that already includes `authoringApp`.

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
+      appId: 'org.example.app.flashcardsCourseApp',
+      widgetId: 'org.example.widget.flashcardsCourseAppSettings',
+      courseAppId: 'flashcards',
+      load: () => import('./FlashcardsSettings'),
+    }),
   ],
 };
```

`courseAppSettingsApp()` builds the app as Authoring builds the calculator's (see `app.tsx` here): it adds the widget to the slot `org.openedx.frontend.slot.authoring.courseAppSettings.v1`, with the course app's role, `courseAppSettingsRole('flashcards')`. The settings' code loads only when they first open, in a chunk of their own. If it fails to load, the slot's alert shows in its place.

An app listed after `authoringApp` that adds settings for one of Authoring's course app IDs, such as `calculator`, takes that course app's settings over in the same way: the slot shows the last widget with the course app's role.
