# Files Page Table Slot

### Slot ID: `org.openedx.frontend.slot.authoring.filesPageTable.v1`

### Slot Props

- `courseId: string` - the ID of the current course.

## Description

This slot holds the main body of the Files page, below its heading. Its default content is the course files table, with its upload area, filters and file cards.

## Examples

### Wrapped with a dashed border (custom layout)

![The files table inside a dashed red border](./screenshot_files_border_wrap.png)

To keep the default content but wrap it in extra markup, replace the slot's layout (not its widget). The layout receives the list of widgets, which includes the default content. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, LayoutOperationTypes, SiteConfig, footerApp, headerApp, shellApp, useWidgets,
+} from '@openedx/frontend-base';

 import { authoringApp } from '@openedx/frontend-app-authoring';

+const DashedBorderLayout = () => {
+  const widgets = useWidgets();
+  return <div style={{ border: 'thick dashed red' }}>{widgets}</div>;
+};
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
+          slotId: 'org.openedx.frontend.slot.authoring.filesPageTable.v1',
+          op: LayoutOperationTypes.REPLACE,
+          component: DashedBorderLayout,
+        },
+      ],
+    },
   ],
 };
```

### Replaced with a custom component

To replace the files table, replace the default content with a component that reads the slot's props. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';

-import { authoringApp } from '@openedx/frontend-app-authoring';
+import { authoringApp, type FilesPageTableSlotProps } from '@openedx/frontend-app-authoring';

+const MyFiles = ({ courseId }: FilesPageTableSlotProps) => <p>Files for {courseId} are managed elsewhere.</p>;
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
+          slotId: 'org.openedx.frontend.slot.authoring.filesPageTable.v1',
+          id: 'org.example.widget.myFiles',
+          op: WidgetOperationTypes.REPLACE,
+          relatedId: 'defaultContent',
+          component: MyFiles,
+        },
+      ],
+    },
   ],
 };
```
