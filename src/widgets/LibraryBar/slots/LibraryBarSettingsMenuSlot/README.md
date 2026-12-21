# Library Bar Settings Menu Slot

### Slot ID: `org.openedx.frontend.slot.authoring.libraryBar.settingsMenu.v1`

### Slot Props

- `libraryId: string` - the ID of the current library.

## Description

The items of the "Settings" menu in the library bar, the row under the Studio header on library pages. Its default content is the built-in item the user may see: "Library Team". It leads to the library's roles and permissions in the Admin Console, for every user, where the site has one. Otherwise it opens the library's team dialog on the current page, and only for users who can edit the library.

The slot's widgets are rendered inside the menu's dropdown. Render each item as the shell's `LinkMenuItem` with `variant="navDropdownItem"`, so it looks and behaves like the built-in ones: a path in the site is followed in the client, anything else is a plain link.

The menu is not shown when it has nothing in it: no built-in item the user may see, and no widget added.

## Examples

### Added item

Add the following to your site config to add a "Licensing" item at the end of the menu. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, LinkMenuItem, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';

 import { authoringApp } from '@openedx/frontend-app-authoring';

+const LicensingItem = ({ libraryId }: { libraryId: string; }) => (
+  <LinkMenuItem
+    variant="navDropdownItem"
+    url={`https://licensing.example.com/${libraryId}`}
+    label="Licensing"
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
+      appId: 'org.example.app.licensing',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.libraryBar.settingsMenu.v1',
+          id: 'org.example.widget.licensingItem',
+          op: WidgetOperationTypes.APPEND,
+          component: LicensingItem,
+        },
+      ],
+    },
   ],
 };
```

To replace the built-in items instead, use `op: WidgetOperationTypes.REPLACE` with `relatedId: 'defaultContent'`.
