# Course Unit Header Actions Slot

### Slot ID: `org.openedx.frontend.slot.authoring.unitHeaderActions.v1`

### Slot Props

- `courseId: string` - the ID of the current course.
- `blockId: string` - the usage key of the unit, or of the other container the page shows (a split test or a library content block).
- `headerNavigationsActions: { handleViewLive: () => void; handlePreview: () => void; handleEdit: () => void }` - the default buttons' actions: open the live version or the preview of the unit in the LMS, in a new tab, and open the container's editor.
- `category: string` - the block's category (`vertical` for a unit, `split_test`, `library_content`, ...).
- `unitTitle: string` - the block's display name.
- `isUnitVerticalType: boolean` - whether the block is a unit (`vertical`). It is `false` on the other containers' pages.
- `verticalBlocks: { id: string; blockId: string; name: string; blockType: string }[]` - the components in the unit.
- `isPublished: boolean` - whether the unit is published.

## Description

This slot renders in the sub-header of the unit page, on the right of the unit title, and is meant for action buttons. The same page shows split tests and library content blocks, so the slot is there too. Its default content is the page's header navigations: the "Preview" and "View live version" buttons on a unit (with "Info" and "Add" when the new unit page design is on), or "Edit" on a split test or a library content block.

## Examples

### Added custom button

![A custom button in the unit header](./images/mybutton_added_to_slot.png)

Add the following to your site config to show an extra button after the default ones. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';
+import { Button } from '@openedx/paragon';

-import { authoringApp } from '@openedx/frontend-app-authoring';
+import { authoringApp, type CourseUnitHeaderActionsSlotProps } from '@openedx/frontend-app-authoring';

+const MyButton = ({ isUnitVerticalType }: CourseUnitHeaderActionsSlotProps) => (
+  isUnitVerticalType ? <Button>My action</Button> : null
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
+      appId: 'org.example.app.myPlugin',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.unitHeaderActions.v1',
+          id: 'org.example.widget.myButton',
+          op: WidgetOperationTypes.APPEND,
+          component: MyButton,
+        },
+      ],
+    },
   ],
 };
```

To replace the default buttons instead, use `op: WidgetOperationTypes.REPLACE` with `relatedId: 'defaultContent'`.
