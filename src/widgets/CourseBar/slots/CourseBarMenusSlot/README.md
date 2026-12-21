# Course Bar Menus Slot

### Slot ID: `org.openedx.frontend.slot.authoring.courseBar.menus.v1`

### Slot Props

- `courseId: string` - the ID of the current course.

## Description

The menus of the course bar, the row under the Studio header on course pages, right of the course's name. The slot has no default content: the course bar adds its three menus to it as widgets, so a site can remove one, reorder them, or add a menu of its own.

| Menu     | Widget ID                                                        | Its items                                                       |
| -------- | ---------------------------------------------------------------- | --------------------------------------------------------------- |
| Content  | `org.openedx.frontend.widget.authoring.courseBarContentMenu.v1`  | `org.openedx.frontend.slot.authoring.courseBar.contentMenu.v1`  |
| Settings | `org.openedx.frontend.widget.authoring.courseBarSettingsMenu.v1` | `org.openedx.frontend.slot.authoring.courseBar.settingsMenu.v1` |
| Tools    | `org.openedx.frontend.widget.authoring.courseBarToolsMenu.v1`    | `org.openedx.frontend.slot.authoring.courseBar.toolsMenu.v1`    |

To add an item to one of the menus, use the slot of its items instead.

A menu added here is rendered beside the others, inside the bar's navigation: a Paragon `NavDropdown` looks like the built-in ones.

## Examples

### Added menu, removed menu

Add the following to your site config to remove the Tools menu and add a "Reports" menu. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, LinkMenuItem, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';
+import { NavDropdown } from '@openedx/paragon';

 import { authoringApp } from '@openedx/frontend-app-authoring';

+const ReportsMenu = ({ courseId }: { courseId: string; }) => (
+  <NavDropdown id="reports-menu" title="Reports">
+    <LinkMenuItem
+      variant="navDropdownItem"
+      url={`https://reports.example.com/${courseId}`}
+      label="All reports"
+    />
+  </NavDropdown>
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
+          slotId: 'org.openedx.frontend.slot.authoring.courseBar.menus.v1',
+          op: WidgetOperationTypes.REMOVE,
+          relatedId: 'org.openedx.frontend.widget.authoring.courseBarToolsMenu.v1',
+        },
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.courseBar.menus.v1',
+          id: 'org.example.widget.reportsMenu',
+          op: WidgetOperationTypes.APPEND,
+          component: ReportsMenu,
+        },
+      ],
+    },
   ],
 };
```
