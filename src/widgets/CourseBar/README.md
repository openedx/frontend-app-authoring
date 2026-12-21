# Course Bar

### App ID: `org.openedx.frontend.app.authoring.courseBar`

### Widget ID: `org.openedx.frontend.widget.authoring.courseBar.v1`

### Slot ID (owned by the shell): `org.openedx.frontend.slot.header.courseNavigationBar.v1`

A second row under the shell's header, on course pages: the course being edited on the left, linking to its outline, then the Content, Settings and Tools menus. Authoring inserts it by default (see `src/slots.tsx`).

The slot is the shell's place for bars under its header, outside the header's own slot, so a site that replaces the header keeps the bar. Despite its name it is not only for Learning's course tabs, which the shell shows there on Learning's pages only.

## When it shows

On every route under `course/:courseId` (role `org.openedx.frontend.role.authoringCourse`), except the full-page editors (`org.openedx.frontend.role.authoringEditor`) and the pages legacy Studio loads in iframes (`org.openedx.frontend.role.authoringEmbed`), which have no header. It is not shown for a course that does not exist.

## What it shows

The identity block: the course's org, number and run on the first line, and its title on the second, cut short when it is too long, with the full title in its `title`. Org and number are those the course displays; the run is the course key's.

The menus are widgets in the slot `org.openedx.frontend.slot.authoring.courseBar.menus.v1`, and each menu's items are the default content of a slot of its own. See the READMEs of the [Course Bar Menus](./slots/CourseBarMenusSlot/README.md), [Content Menu](./slots/CourseBarContentMenuSlot/README.md), [Settings Menu](./slots/CourseBarSettingsMenuSlot/README.md) and [Tools Menu](./slots/CourseBarToolsMenuSlot/README.md) slots. The slots are the bar's own: their props types are exported from `@openedx/frontend-app-authoring/widgets`, with the bar's app and its widget ID. Items and their gating are those of the legacy Studio header's menus. A menu with nothing in it is not shown.

## Stable hooks

| Element        | Hook                                                                                             |
| -------------- | ------------------------------------------------------------------------------------------------ |
| The bar        | `id="studio-context-bar"`, `data-context="course"`                                               |
| Identity link  | `data-testid="course-lock-up-block"`                                                             |
| Identity lines | `data-testid="course-org-number"`, `data-testid="course-title"`                                  |
| Menu toggles   | `id="context-bar-content-menu"`, `id="context-bar-settings-menu"`, `id="context-bar-tools-menu"` |

## Sticking

On wide screens the bar is styled to stick to the top of the window as the page scrolls, and publishes its height on the document's root element as `--authoring-context-bar-height` while it does, for things that stick under it. It can only stick where the shell lets a widget under its header leave the box it wraps its header slots in. Where the shell does not, it scrolls away with the header, and the property is not set. Below the shell's mobile breakpoint the bar never sticks, and its menus wrap under the course's name.

## Building a bar of your own

The course bar and the library bar are built from parts the package exports: `ContextBar` (the row, its stickiness included), `ContextBarIdentity` (the block on the left), `ContextBarMenu` (a dropdown whose items are the default content of a slot of its own) and `ContextBarLoading` (the bar while its code or data loads, holding its height). Their props types are exported too. The bar's styles come with `AuthoringWidgetProviders`, so a bar wraps itself in it, and loads lazily with its widget.

A bar for another app's course pages, say, which it adds to the shell's slot with a condition on its own route role:

```tsx
import {
  AuthoringWidgetProviders,
  ContextBar,
  ContextBarIdentity,
  ContextBarMenu,
} from '@openedx/frontend-app-authoring';

const ReportsBar = ({ courseId, courseName }: { courseId: string; courseName: string; }) => (
  <AuthoringWidgetProviders>
    <ContextBar
      context="course"
      label="Course"
      identity={<ContextBarIdentity to={`/reports/${courseId}`} keyLine={courseId} title={courseName} />}
      menus={
        <ContextBarMenu
          slotId="org.example.slot.reports.bar.reportsMenu.v1"
          toggleId="reports-bar-menu"
          label="Reports"
          items={[{ href: `/reports/${courseId}/grades`, title: 'Grades' }]}
          slotProps={{ courseId }}
        />
      }
    />
  </AuthoringWidgetProviders>
);
```

`context` is `course` or `library`, and goes to the bar's `data-context`.

## Examples

### Remove the bar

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
+      appId: 'org.example.app.noCourseBar',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.header.courseNavigationBar.v1',
+          op: WidgetOperationTypes.REMOVE,
+          relatedId: 'org.openedx.frontend.widget.authoring.courseBar.v1',
+        },
+      ],
+    },
   ],
 };
```
