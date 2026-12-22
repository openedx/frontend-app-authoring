# Additional Course Plugin Slot

### Slot ID: `org.openedx.frontend.slot.authoring.additionalCoursePlugin.v1`

### Slot Props

- `courseId: string` - the ID of the current course.

## Description

This slot renders at the end of the grid of course app cards on the Pages & Resources page, as one more card in the grid. It has no default content: it renders nothing until a site adds a widget.

It is the page's only slot for extra cards. The "Content permissions" section further down, which shows the Xpert unit summaries and Learning Assistant apps when the course has them, has none of its own.

## Examples

### Added custom card

![A custom card at the end of the Pages & Resources grid](./images/additional-course-plugin-slot-example.png)

Add the following to your site config to show a custom card at the end of the grid. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';
+import { Badge, Card } from '@openedx/paragon';
+import { Settings } from '@openedx/paragon/icons';

-import { authoringApp } from '@openedx/frontend-app-authoring';
+import { authoringApp, type AdditionalCoursePluginSlotProps } from '@openedx/frontend-app-authoring';

+const AdditionalCourseCard = ({ courseId }: AdditionalCoursePluginSlotProps) => (
+  <Card className="shadow justify-content-between">
+    <Card.Header
+      title="Additional Course"
+      subtitle={<Badge variant="success" className="mt-1">{courseId}</Badge>}
+      actions={<Settings />}
+      size="sm"
+    />
+    <Card.Body>
+      <Card.Section>Additional course description. Or anything else.</Card.Section>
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
+          slotId: 'org.openedx.frontend.slot.authoring.additionalCoursePlugin.v1',
+          id: 'org.example.widget.additionalCourseCard',
+          op: WidgetOperationTypes.APPEND,
+          component: AdditionalCourseCard,
+        },
+      ],
+    },
   ],
 };
```
