# Library Bar

### App ID: `org.openedx.frontend.app.authoring.libraryBar`

### Widget ID: `org.openedx.frontend.widget.authoring.libraryBar.v1`

### Slot ID (owned by the shell): `org.openedx.frontend.slot.header.courseNavigationBar.v1`

A second row under the shell's header, on library pages: the library being edited on the left, linking to its home page, then the Settings and Tools menus. Authoring inserts it by default (see `src/slots.tsx`).

The slot is the shell's place for bars under its header, outside the header's own slot, so a site that replaces the header keeps the bar. Despite its name it is not only for courses.

## When it shows

On every route under `library/:libraryId` (role `org.openedx.frontend.role.authoringLibrary`): the library's home and its tabs, its collections, sections, subsections and units, and its backup and import pages. Not on the pages that have no library of their own (`library/create`, `libraries-v1/migrate`, `/libraries`), nor on the pages legacy Studio loads in iframes (`org.openedx.frontend.role.authoringEmbed`), such as the component pickers. It is not shown for a library that cannot be loaded.

It shares the library's data with the page: it adds no request.

## What it shows

The identity block: the library's org and slug on the first line, and its title on the second, cut short when it is too long, with the full title in its `title`.

The menus are widgets in the slot `org.openedx.frontend.slot.authoring.libraryBar.menus.v1`, and each menu's items are the default content of a slot of its own. See the READMEs of the [Library Bar Menus](./slots/LibraryBarMenusSlot/README.md), [Settings Menu](./slots/LibraryBarSettingsMenuSlot/README.md) and [Tools Menu](./slots/LibraryBarToolsMenuSlot/README.md) slots. The slots are the bar's own: their props types are exported from `@openedx/frontend-app-authoring/widgets`, with the bar's app and its widget ID. Items and their gating are those of the legacy Studio header's library menus. A menu with nothing in it is not shown: Settings, for instance, for a user who cannot edit the library on a site without an Admin Console.

## Stable hooks

| Element        | Hook                                                            |
| -------------- | --------------------------------------------------------------- |
| The bar        | `id="studio-context-bar"`, `data-context="library"`             |
| Identity link  | `data-testid="course-lock-up-block"`                            |
| Identity lines | `data-testid="course-org-number"`, `data-testid="course-title"` |
| Menu toggles   | `id="context-bar-settings-menu"`, `id="context-bar-tools-menu"` |

The identity's test IDs are the legacy header's, which used them for libraries too.

## Sticking

As the course bar's: see [its README](../CourseBar/README.md).

## Building a bar of your own

The bar is built from parts the package exports, as the course bar is. Its README shows how to build one.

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
+      appId: 'org.example.app.noLibraryBar',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.header.courseNavigationBar.v1',
+          op: WidgetOperationTypes.REMOVE,
+          relatedId: 'org.openedx.frontend.widget.authoring.libraryBar.v1',
+        },
+      ],
+    },
   ],
 };
```
