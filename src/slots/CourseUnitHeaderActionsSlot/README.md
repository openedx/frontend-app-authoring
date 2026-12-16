# Course Unit Header Actions Slot

### Slot ID: `org.openedx.frontend.slot.authoring.unitHeaderActions.v1`

### Slot Props

- `courseId: string` - the ID of the current course.
- `headerNavigationsActions: { handleViewLive: () => void; handlePreview: () => void; handleEdit: () => void }` - the header's actions.
- `category: string` - the unit's category (`vertical`, `library_content`, ...).
- `unitTitle: string` - the unit's display name.
- `isUnitVerticalType: boolean` - whether the unit is a `vertical`. It is `false` for others, like library blocks.
- `verticalBlocks: { id: string; blockId: string; name: string; blockType: string }[]` - the components in the unit.
- `isPublished: boolean` - whether the unit is published.

## Description

This slot renders in the sub-header of the unit page, on the right of the unit title, and is meant for action buttons. Its default content is the unit's header navigations: the "View live version" and "Preview" buttons, or "Edit" for a library block.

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
+import {
+  authoringApp, courseUnitHeaderActionsSlotId, type CourseUnitHeaderActionsSlotProps,
+} from '@openedx/frontend-app-authoring';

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
+          slotId: courseUnitHeaderActionsSlotId,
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
