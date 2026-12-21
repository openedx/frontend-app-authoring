# Edit Video Alerts Slot

### Slot ID: `org.openedx.frontend.slot.authoring.editVideoAlerts.v1`

### Slot Props

- `courseId: string` - the ID of the current course.

## Description

This slot renders after the alerts at the top of the Videos page, above its heading, and is meant for more alerts. It has no default content: it renders nothing until a site adds a widget.

## Examples

### Added alert

![A custom alert on the Videos page](./screenshot_videos_alert_added.png)

Add the following to your site config to show a custom alert on the Videos page. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';
+import { Alert } from '@openedx/paragon';

-import { authoringApp } from '@openedx/frontend-app-authoring';
+import { authoringApp, type EditVideoAlertsSlotProps } from '@openedx/frontend-app-authoring';

+const TestAlert = ({ courseId }: EditVideoAlertsSlotProps) => (
+  <Alert variant="warning">This is a test alert for {courseId}</Alert>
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
+          slotId: 'org.openedx.frontend.slot.authoring.editVideoAlerts.v1',
+          id: 'org.example.widget.testAlert',
+          op: WidgetOperationTypes.APPEND,
+          component: TestAlert,
+        },
+      ],
+    },
   ],
 };
```
