# Edit File Alerts Slot

### Slot ID: `org.openedx.frontend.slot.authoring.editFileAlerts.v1`

### Slot Props

- `courseId: string` - the ID of the current course.

## Description

This slot renders after the alerts at the top of the Files page, above its heading, and is meant for more alerts. It has no default content: it renders nothing until a site adds a widget.

## Examples

### Added alert

![A custom alert on the Files page](./screenshot_files_alert_added.png)

Add the following to your site config to show a custom alert on the Files page. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';
+import { Alert } from '@openedx/paragon';

-import { authoringApp } from '@openedx/frontend-app-authoring';
+import { authoringApp, type EditFileAlertsSlotProps } from '@openedx/frontend-app-authoring';

+const TestAlert = ({ courseId }: EditFileAlertsSlotProps) => (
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
+          slotId: 'org.openedx.frontend.slot.authoring.editFileAlerts.v1',
+          id: 'org.example.widget.testAlert',
+          op: WidgetOperationTypes.APPEND,
+          component: TestAlert,
+        },
+      ],
+    },
   ],
 };
```
