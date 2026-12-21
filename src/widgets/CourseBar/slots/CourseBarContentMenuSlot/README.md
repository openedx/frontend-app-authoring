# Course Bar Content Menu Slot

### Slot ID: `org.openedx.frontend.slot.authoring.courseBar.contentMenu.v1`

### Slot Props

- `courseId: string` - the ID of the current course.

## Description

The items of the "Content" menu in the course bar, the row under the Studio header on course pages. Its default content is the built-in items the user may see: Outline, Library Updates, Course Updates, Pages & Resources, Files and Videos.

The slot's widgets are rendered inside the menu's dropdown. Render each item as the shell's `LinkMenuItem` with `variant="navDropdownItem"`, so it looks and behaves like the built-in ones: a path in the site is followed in the client, anything else is a plain link.

The menu is not shown when it has nothing in it: no built-in item the user may see, and no widget added.

## Examples

### Added item

Add the following to your site config to add a "Reports" item at the end of the menu. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, LinkMenuItem, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';

 import { authoringApp } from '@openedx/frontend-app-authoring';

+const ReportsItem = ({ courseId }: { courseId: string; }) => (
+  <LinkMenuItem
+    variant="navDropdownItem"
+    url={`https://reports.example.com/${courseId}`}
+    label="Reports"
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
+      appId: 'org.example.app.reports',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.courseBar.contentMenu.v1',
+          id: 'org.example.widget.reportsItem',
+          op: WidgetOperationTypes.APPEND,
+          component: ReportsItem,
+        },
+      ],
+    },
   ],
 };
```

To replace the built-in items instead, use `op: WidgetOperationTypes.REPLACE` with `relatedId: 'defaultContent'`.
