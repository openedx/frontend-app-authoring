# Course Authoring Outline Sidebar Slot

### Slot ID: `org.openedx.frontend.slot.authoring.outlineSidebar.v1`

### Slot Props

- `courseId: string` - the ID of the current course.
- `courseName: string` - the course's display name.
- `sections: { id: string; displayName: string; graded: boolean; category: string }[]` - the course's sections.

## Description

This slot holds the sidebar on the right of the Course Outline page. Its default content is the outline sidebar: the info, add, align and help pages, with the buttons that switch between them.

The sidebar's pages come from `OutlineSidebarPagesContext`, which the page provides above the slot. A slot layout can read it with `useOutlineSidebarPagesContext()` and provide a changed copy to the widgets it renders, which is how a plugin adds a page (see the last example).

## Examples

### Wrapped with a dashed border (custom layout)

![The outline sidebar inside a dashed red border](./images/outline_sidebar_with_border.png)

To keep the default content but wrap it in extra markup, replace the slot's layout (not its widget). The layout receives the list of widgets, which includes the default content. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, LayoutOperationTypes, SiteConfig, footerApp, headerApp, shellApp, useWidgets,
+} from '@openedx/frontend-base';

-import { authoringApp } from '@openedx/frontend-app-authoring';
+import { authoringApp, courseAuthoringOutlineSidebarSlotId } from '@openedx/frontend-app-authoring';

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
+          slotId: courseAuthoringOutlineSidebarSlotId,
+          op: LayoutOperationTypes.REPLACE,
+          component: DashedBorderLayout,
+        },
+      ],
+    },
   ],
 };
```

### Replaced with a custom component

To replace the sidebar entirely, replace the default content with a component that reads the slot's props:

```diff
-import { authoringApp } from '@openedx/frontend-app-authoring';
+import {
+  authoringApp, courseAuthoringOutlineSidebarSlotId, type CourseAuthoringOutlineSidebarSlotProps,
+} from '@openedx/frontend-app-authoring';

+const SectionList = ({ courseName, sections }: CourseAuthoringOutlineSidebarSlotProps) => (
+  <>
+    <h4>{courseName}</h4>
+    <ul>{sections.map((section) => <li key={section.id}>{section.displayName}</li>)}</ul>
+  </>
+);
+
+        {
+          slotId: courseAuthoringOutlineSidebarSlotId,
+          id: 'org.example.widget.sectionList',
+          op: WidgetOperationTypes.REPLACE,
+          relatedId: 'defaultContent',
+          component: SectionList,
+        },
```

### Added sidebar page

On the legacy plugin framework, a plugin added a page to the sidebar by wrapping the default content in a new `OutlineSidebarPagesContext.Provider`. Here, the plugin replaces the slot's layout with one that does the same around the widgets:

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, LayoutOperationTypes, SiteConfig, footerApp, headerApp, shellApp, useWidgets,
+} from '@openedx/frontend-base';
+import { AutoGraph } from '@openedx/paragon/icons';
+import { useMemo } from 'react';

-import { authoringApp } from '@openedx/frontend-app-authoring';
+import {
+  authoringApp,
+  courseAuthoringOutlineSidebarSlotId,
+  OutlineSidebarPagesContext,
+  useOutlineSidebarPagesContext,
+} from '@openedx/frontend-app-authoring';

+const AnalyticsPage = () => <p>Course analytics</p>;
+
+const AnalyticsSidebarLayout = () => {
+  const widgets = useWidgets();
+  const sidebarPages = useOutlineSidebarPagesContext();
+  const pages = useMemo(() => ({
+    ...sidebarPages,
+    analytics: {
+      component: AnalyticsPage,
+      icon: AutoGraph,
+      title: { id: 'example.analytics.title', defaultMessage: 'Analytics' },
+    },
+  }), [sidebarPages]);
+
+  return <OutlineSidebarPagesContext.Provider value={pages}>{widgets}</OutlineSidebarPagesContext.Provider>;
+};
+
+        {
+          slotId: courseAuthoringOutlineSidebarSlotId,
+          op: LayoutOperationTypes.REPLACE,
+          component: AnalyticsSidebarLayout,
+        },
```
