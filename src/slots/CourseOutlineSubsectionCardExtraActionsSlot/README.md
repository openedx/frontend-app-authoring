# Course Outline Subsection Card Extra Actions Slot

### Slot ID: `org.openedx.frontend.slot.authoring.outlineSubsectionCardExtraActions.v1`

### Slot Props

- `courseId: string` - the ID of the current course.
- `section: XBlock` - the section the subsection is in.
- `subsection: XBlock` - the subsection the card shows.

`XBlock` is the outline's block: `id`, `displayName`, `category`, `published`, `hasChanges`, `visibilityState`, `actions`, `childInfo` and more.

## Description

This slot renders in the header of each subsection card on the Course Outline page, just before the card's menu, and is best suited for icon buttons. It has no default content: it renders nothing until a site adds a widget.

## Examples

### Added icon button

The subsection card by default:

![The subsection card](./images/default_view.png)

With a custom icon button:

![The subsection card with an extra icon button](./images/custom_icon_button_inserted.png)

Add the following to your site config to show an icon button on each subsection card. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';
+import { IconButton } from '@openedx/paragon';
+import { Help } from '@openedx/paragon/icons';

-import { authoringApp } from '@openedx/frontend-app-authoring';
+import { authoringApp, type CourseOutlineSubsectionCardExtraActionsSlotProps } from '@openedx/frontend-app-authoring';

+const MyIconButton = ({ subsection }: CourseOutlineSubsectionCardExtraActionsSlotProps) => (
+  <IconButton iconAs={Help} alt={`Help for ${subsection.displayName}`} />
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
+          slotId: 'org.openedx.frontend.slot.authoring.outlineSubsectionCardExtraActions.v1',
+          id: 'org.example.widget.myIconButton',
+          op: WidgetOperationTypes.APPEND,
+          component: MyIconButton,
+        },
+      ],
+    },
   ],
 };
```
