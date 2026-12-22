# Course Bar Settings Menu Slot

### Slot ID: `org.openedx.frontend.slot.authoring.courseBar.settingsMenu.v1`

### Slot Props

- `courseId: string` - the ID of the current course.

## Description

The items of the "Settings" menu in the course bar, the row under the Studio header on course pages. Its default content is the built-in items the user may see: Schedule & Details, Grading, Course Team (or Roles and Permissions, in the Admin Console, where the site has one and the `authz.enable_course_authoring` waffle flag is on), Group Configurations, Advanced Settings and Certificates.

The slot's widgets are rendered inside the menu's dropdown. Render each item as the shell's `LinkMenuItem` with `variant="navDropdownItem"`, so it looks and behaves like the built-in ones: a path in the site is followed in the client, anything else is a plain link.

The menu is not shown when it has nothing in it: no built-in item the user may see, and no widget added.

## Examples

### Added item

Add the following to your site config to add an "Enrollment" item at the end of the menu. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, LinkMenuItem, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';

 import { authoringApp } from '@openedx/frontend-app-authoring';

+const EnrollmentItem = ({ courseId }: { courseId: string; }) => (
+  <LinkMenuItem
+    variant="navDropdownItem"
+    url={`https://enrollment.example.com/${courseId}`}
+    label="Enrollment"
+  />
+);
+
 const siteConfig: SiteConfig = {
   // ...
   apps: [
     shellApp,
     headerApp,
     footerApp,
     authoringApp,
+    {
+      appId: 'org.example.app.enrollment',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.courseBar.settingsMenu.v1',
+          id: 'org.example.widget.enrollmentItem',
+          op: WidgetOperationTypes.APPEND,
+          component: EnrollmentItem,
+        },
+      ],
+    },
   ],
 };
```

To replace the built-in items instead, use `op: WidgetOperationTypes.REPLACE` with `relatedId: 'defaultContent'`.
