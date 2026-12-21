# Course Authoring Unit Sidebar Slot

### Slot ID: `org.openedx.frontend.slot.authoring.unitSidebar.v1`

### Slot Props

- `blockId: string` - the usage key of the unit being viewed or edited.
- `courseId: string` - the ID of the current course.
- `unitTitle: string` - the unit's display name.
- `xBlocks: { id: string; name: string; blockType: string }[]` - the components in the unit.
- `readOnly: boolean` - `true` if the user cannot edit the unit.
- `isUnitVerticalType: boolean` - whether the unit's category is `vertical`.
- `isSplitTestType: boolean` - whether the unit's category is `split_test`.

## Description

This slot holds the sidebar on the right of the unit page. It is not rendered for units from a legacy library.

With the new unit page design (`ENABLE_UNIT_PAGE_NEW_DESIGN`), the sidebar is a rail of buttons, one per page, and a panel beside it that shows the page whose button is selected, under a menu of all the pages. The slot has no default content. Each page is a widget in it, which Authoring adds, so a site can remove a page, replace one, or add its own:

| Page  | Widget ID                                                       | Page key | Shown                                                                                                                                                   |
| ----- | --------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Info  | `org.openedx.frontend.widget.authoring.unitSidebarInfoPage.v1`  | `info`   | always                                                                                                                                                  |
| Add   | `org.openedx.frontend.widget.authoring.unitSidebarAddPage.v1`   | `add`    | to those who can edit the course's content, when the unit is not read-only; disabled, with a tooltip, while a component is selected and in a split test |
| Align | `org.openedx.frontend.widget.authoring.unitSidebarAlignPage.v1` | `align`  | when `ENABLE_TAGGING_TAXONOMY_PAGES` is on                                                                                                              |

A page widget receives the slot's props. What makes a widget a page is its options, set with a widget options operation on its ID:

- `icon: ComponentType` - the page's button, such as a Paragon icon.
- `title: MessageDescriptor` - the page's name: the button's label and the page's entry in the menu.
- `pageKey?: string` - the name the page goes by in the page's address (`?sidebar=info`). Defaults to the widget's ID.

The slot's layout shows a widget as a page only when its options give it an `icon` and a `title`, and leaves out any other widget. Options operations merge in the order the apps are listed, so a site can also change the icon or title of a built-in page.

The page opens on Info, and on whichever page the address names. If that page is not shown, the first page is.

Without the new design, the slot's layout is the legacy sidebar instead, which shows no pages. It holds the [Legacy Unit Sidebar slot](../LegacyUnitSidebarSlot/README.md).

To change the sidebar as a whole, with either design, replace the slot's layout: the replacement receives the widgets (`useWidgets()`, with `byId()` to pick one) and the slot's props (`useSlotContext()`). The layout draws the sidebar's column beside the page's content as well, and draws nothing when there is no page, so a replacement draws whatever it needs there, or nothing.

## Examples

### Added page, removed page

Add the following to your site config to remove the Align page and add a page that lists the unit's problems. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';
+import { Assignment } from '@openedx/paragon/icons';

-import { authoringApp } from '@openedx/frontend-app-authoring';
+import {
+  authoringApp,
+  type CourseAuthoringUnitSidebarSlotProps,
+  sidebarPageOperations,
+} from '@openedx/frontend-app-authoring';

+const ProblemsPage = ({ unitTitle, xBlocks }: CourseAuthoringUnitSidebarSlotProps) => (
+  <>
+    <h4 className="h4">{unitTitle}: Problem Blocks</h4>
+    <ul>
+      {xBlocks
+        .filter((block) => block.blockType === 'problem')
+        .map((block) => <li key={block.id}>{block.name}</li>)}
+    </ul>
+  </>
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
+      appId: 'org.example.app.problems',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.unitSidebar.v1',
+          op: WidgetOperationTypes.REMOVE,
+          relatedId: 'org.openedx.frontend.widget.authoring.unitSidebarAlignPage.v1',
+        },
+        ...sidebarPageOperations('org.openedx.frontend.slot.authoring.unitSidebar.v1', [
+          {
+            id: 'org.example.widget.problemsPage',
+            component: ProblemsPage,
+            options: {
+              pageKey: 'problems',
+              icon: Assignment,
+              title: { id: 'example.problems.title', defaultMessage: 'Problems' },
+            },
+          },
+        ]),
+      ],
+    },
   ],
 };
```

`sidebarPageOperations()` turns each page into the two operations a page needs: an `APPEND` of its widget, and an `OPTIONS` operation with its options. With the page in a module of its own, `component: lazySidebarPage(() => import('./ProblemsPage'))` keeps the page's code out of the site's entry bundle until the page first shows, as Authoring's own pages do.

To put the page elsewhere on the rail, write its two operations by hand, with `WidgetOperationTypes.INSERT_BEFORE` or `INSERT_AFTER` in place of the `APPEND`, and a built-in page's widget ID as `relatedId`.

### Replaced page

To replace what a built-in page shows but keep its button, replace its widget with one under the same ID: its options, and so its button, stay as they are.

```diff
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.unitSidebar.v1',
+          id: 'org.openedx.frontend.widget.authoring.unitSidebarAlignPage.v1',
+          op: WidgetOperationTypes.REPLACE,
+          relatedId: 'org.openedx.frontend.widget.authoring.unitSidebarAlignPage.v1',
+          element: <p>Tags are managed by your course team lead.</p>,
+        },
```

To rename it, or give it another icon, set its options instead:

```diff
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.unitSidebar.v1',
+          op: WidgetOperationTypes.OPTIONS,
+          relatedId: 'org.openedx.frontend.widget.authoring.unitSidebarAlignPage.v1',
+          options: { title: { id: 'example.align.title', defaultMessage: 'Tags' } },
+        },
```

### Replaced sidebar

To replace the sidebar entirely, with either design, replace the slot's layout with a component that reads the slot's props:

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, LayoutOperationTypes, SiteConfig, footerApp, headerApp, shellApp, useSlotContext,
+} from '@openedx/frontend-base';

-import { authoringApp } from '@openedx/frontend-app-authoring';
+import {
+  authoringApp, type CourseAuthoringUnitSidebarSlotProps,
+} from '@openedx/frontend-app-authoring';

+const ComponentList = () => {
+  const { unitTitle, xBlocks } = useSlotContext() as unknown as CourseAuthoringUnitSidebarSlotProps;
+  return (
+    <>
+      <h4>{unitTitle}</h4>
+      <ul>{xBlocks.map((block) => <li key={block.id}>{block.name}</li>)}</ul>
+    </>
+  );
+};
+
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.unitSidebar.v1',
+          op: LayoutOperationTypes.REPLACE,
+          component: ComponentList,
+        },
```
