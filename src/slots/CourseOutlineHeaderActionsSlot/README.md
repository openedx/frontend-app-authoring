# Course Outline Header Actions Slot

### Slot ID: `org.openedx.frontend.slot.authoring.outlineHeaderActions.v1`

### Slot Props

- `courseId: string` - the ID of the current course.
- `isReIndexShow: boolean` - whether the reindex button is shown.
- `isSectionsExpanded: boolean` - whether the outline's sections are expanded.
- `isDisabledReindexButton: boolean` - whether the reindex button is disabled.
- `headerNavigationsActions: { handleNewSection: () => void; handleReIndex: () => void; handleExpandAll: () => void; lmsLink: string }` - the header's actions, and the link to the course in the LMS.
- `hasSections: boolean` - whether the outline has sections.
- `courseActions: XBlockActions` - what the user can do with the course's blocks (`deletable`, `draggable`, `childAddable`, `duplicable`, ...).
- `errors?: OutlinePageErrors` - the outline page's API errors, if any.
- `sections: { id: string; displayName: string }[]` - the course's sections.

## Description

This slot renders in the sub-header of the Course Outline page, on the right of the course name, and is meant for action buttons. Its default content is the outline's header actions: the "New section", "Reindex" and "View live" buttons.

## Examples

### Added custom button

![A custom button in the outline header](./images/mybutton_added_to_the_slot.png)

Add the following to your site config to show an extra button after the default ones. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';
+import { Button } from '@openedx/paragon';

-import { authoringApp } from '@openedx/frontend-app-authoring';
+import {
+  authoringApp, courseOutlineHeaderActionsSlotId, type CourseOutlineHeaderActionsSlotProps,
+} from '@openedx/frontend-app-authoring';

+const MyButton = ({ hasSections }: CourseOutlineHeaderActionsSlotProps) => (
+  <Button disabled={!hasSections}>My action</Button>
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
+          slotId: courseOutlineHeaderActionsSlotId,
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
