# Course Authoring Outline Sidebar Slot

### Slot ID: `org.openedx.frontend.slot.authoring.outlineSidebar.v1`

### Slot Props

- `courseId: string` - the ID of the current course.
- `courseName: string` - the course's display name.
- `sections: { id: string; displayName: string; graded: boolean; category: string }[]` - the course's sections.

## Description

This slot holds the sidebar on the right of the Course Outline page: a rail of buttons, one per page, and a panel beside it that shows the page whose button is selected, under a menu of all the pages.

The slot has no default content. Each page is a widget in it, which Authoring adds, so a site can remove a page, replace one, or add its own:

| Page  | Widget ID                                                          | Page key | Shown                                      |
| ----- | ------------------------------------------------------------------ | -------- | ------------------------------------------ |
| Info  | `org.openedx.frontend.widget.authoring.outlineSidebarInfoPage.v1`  | `info`   | always                                     |
| Add   | `org.openedx.frontend.widget.authoring.outlineSidebarAddPage.v1`   | `add`    | to those who can edit the course's content |
| Align | `org.openedx.frontend.widget.authoring.outlineSidebarAlignPage.v1` | `align`  | when `ENABLE_TAGGING_TAXONOMY_PAGES` is on |
| Help  | `org.openedx.frontend.widget.authoring.outlineSidebarHelpPage.v1`  | `help`   | always                                     |

A page widget receives the slot's props. What makes a widget a page is its options, set with a widget options operation on its ID:

- `icon: ComponentType` - the page's button, such as a Paragon icon.
- `title: MessageDescriptor` - the page's name: the button's label and the page's entry in the menu.
- `pageKey?: string` - the name the page goes by in the page's address (`?sidebar=info`). Defaults to the widget's ID.

The slot's layout shows a widget as a page only when its options give it an `icon` and a `title`, and leaves out any other widget. Options operations merge in the order the apps are listed, so a site can also change the icon or title of a built-in page.

The page opens on Info, and on whichever page the address names. If that page is not shown, the first page is.

To change the sidebar as a whole, replace the slot's layout: the replacement receives the widgets (`useWidgets()`, with `byId()` to pick one) and the slot's props (`useSlotContext()`). The layout draws the sidebar's column beside the page's content as well, and draws nothing when there is no page, so a replacement draws whatever it needs there, or nothing.

## Examples

### Added page, removed page

Add the following to your site config to remove the Help page and add an "Analytics" page. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';
+import { AutoGraph } from '@openedx/paragon/icons';

-import { authoringApp } from '@openedx/frontend-app-authoring';
+import {
+  authoringApp,
+  type CourseAuthoringOutlineSidebarSlotProps,
+  sidebarPageOperations,
+} from '@openedx/frontend-app-authoring';

+const AnalyticsPage = ({ courseId }: CourseAuthoringOutlineSidebarSlotProps) => (
+  <p>Analytics for {courseId}</p>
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
+      appId: 'org.example.app.analytics',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.outlineSidebar.v1',
+          op: WidgetOperationTypes.REMOVE,
+          relatedId: 'org.openedx.frontend.widget.authoring.outlineSidebarHelpPage.v1',
+        },
+        ...sidebarPageOperations('org.openedx.frontend.slot.authoring.outlineSidebar.v1', [
+          {
+            id: 'org.example.widget.analyticsPage',
+            component: AnalyticsPage,
+            options: {
+              pageKey: 'analytics',
+              icon: AutoGraph,
+              title: { id: 'example.analytics.title', defaultMessage: 'Analytics' },
+            },
+          },
+        ]),
+      ],
+    },
   ],
 };
```

`sidebarPageOperations()` turns each page into the two operations a page needs: an `APPEND` of its widget, and an `OPTIONS` operation with its options. With the page in a module of its own, `component: lazySidebarPage(() => import('./AnalyticsPage'))` keeps the page's code out of the site's entry bundle until the page first shows, as Authoring's own pages do.

To put the page elsewhere on the rail, write its two operations by hand, with `WidgetOperationTypes.INSERT_BEFORE` or `INSERT_AFTER` in place of the `APPEND`, and a built-in page's widget ID as `relatedId`.

### Replaced page

To replace what a built-in page shows but keep its button, replace its widget with one under the same ID: its options, and so its button, stay as they are.

```diff
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.outlineSidebar.v1',
+          id: 'org.openedx.frontend.widget.authoring.outlineSidebarHelpPage.v1',
+          op: WidgetOperationTypes.REPLACE,
+          relatedId: 'org.openedx.frontend.widget.authoring.outlineSidebarHelpPage.v1',
+          element: <p>Ask your course team lead.</p>,
+        },
```

To rename it, or give it another icon, set its options instead:

```diff
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.outlineSidebar.v1',
+          op: WidgetOperationTypes.OPTIONS,
+          relatedId: 'org.openedx.frontend.widget.authoring.outlineSidebarHelpPage.v1',
+          options: { title: { id: 'example.help.title', defaultMessage: 'Guide' } },
+        },
```

### Replaced sidebar

To replace the sidebar entirely, replace the slot's layout with a component that reads the slot's props:

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, LayoutOperationTypes, SiteConfig, footerApp, headerApp, shellApp, useSlotContext,
+} from '@openedx/frontend-base';

-import { authoringApp } from '@openedx/frontend-app-authoring';
+import {
+  authoringApp, type CourseAuthoringOutlineSidebarSlotProps,
+} from '@openedx/frontend-app-authoring';

+const SectionList = () => {
+  const { courseName, sections } = useSlotContext() as unknown as CourseAuthoringOutlineSidebarSlotProps;
+  return (
+    <>
+      <h4>{courseName}</h4>
+      <ul>{sections.map((section) => <li key={section.id}>{section.displayName}</li>)}</ul>
+    </>
+  );
+};
+
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.outlineSidebar.v1',
+          op: LayoutOperationTypes.REPLACE,
+          component: SectionList,
+        },
```
