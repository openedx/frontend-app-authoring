# Additional Course Content Plugin Slot

### Slot ID: `org.openedx.frontend.slot.authoring.additionalCourseContentPlugin.v1`

### Slot Props

- `courseId: string` - the ID of the current course.

## Description

This slot renders at the end of the grid of cards in the "Content permissions" section of the Pages & Resources page, as one more card in the grid. That section only shows when the course has the Xpert unit summaries or the Learning Assistant app. The slot has no default content: it renders nothing until a site adds a widget.

## Examples

### Added custom card

Add the following to your site config to show a custom card at the end of the "Content permissions" section. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';
+import { Card } from '@openedx/paragon';

-import { authoringApp } from '@openedx/frontend-app-authoring';
+import {
+  additionalCourseContentPluginSlotId, authoringApp, type AdditionalCourseContentPluginSlotProps,
+} from '@openedx/frontend-app-authoring';

+const ContentPermissionCard = ({ courseId }: AdditionalCourseContentPluginSlotProps) => (
+  <Card className="shadow">
+    <Card.Header title="My content permission" size="sm" />
+    <Card.Body>
+      <Card.Section>Settings for {courseId}.</Card.Section>
+    </Card.Body>
+  </Card>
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
+          slotId: additionalCourseContentPluginSlotId,
+          id: 'org.example.widget.contentPermissionCard',
+          op: WidgetOperationTypes.APPEND,
+          component: ContentPermissionCard,
+        },
+      ],
+    },
   ],
 };
```
