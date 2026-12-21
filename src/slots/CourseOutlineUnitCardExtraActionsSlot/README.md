# Course Outline Unit Card Extra Actions Slot

### Slot ID: `org.openedx.frontend.slot.authoring.outlineUnitCardExtraActions.v1`

### Slot Props

- `courseId: string` - the ID of the current course.
- `unit: XBlock` - the unit the card shows.
- `subsection: XBlock` - the subsection the unit is in.
- `section: XBlock` - the section the unit is in.

`XBlock` is the outline's block: `id`, `displayName`, `category`, `published`, `hasChanges`, `visibilityState`, `actions` and more.

## Description

This slot renders in the header of each unit card on the Course Outline page, just before the card's menu, and is best suited for icon buttons. It has no default content: it renders nothing until a site adds a widget.

## Examples

### Added icon button

The unit card by default:

![The unit card](./images/default_view.png)

With custom icon buttons:

![The unit card with extra icon buttons](./images/custom_buttons_added_to_slot.png)

Add the following to your site config to show an icon button on each unit card. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';
+import { IconButton } from '@openedx/paragon';
+import { Help } from '@openedx/paragon/icons';

-import { authoringApp } from '@openedx/frontend-app-authoring';
+import { authoringApp, type CourseOutlineUnitCardExtraActionsSlotProps } from '@openedx/frontend-app-authoring';

+const MyIconButton = ({ unit }: CourseOutlineUnitCardExtraActionsSlotProps) => (
+  <IconButton iconAs={Help} alt={`Help for ${unit.displayName}`} />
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
+          slotId: 'org.openedx.frontend.slot.authoring.outlineUnitCardExtraActions.v1',
+          id: 'org.example.widget.myIconButton',
+          op: WidgetOperationTypes.APPEND,
+          component: MyIconButton,
+        },
+      ],
+    },
   ],
 };
```
