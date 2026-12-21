# Course Authoring Unit Sidebar Slot

### Slot ID: `org.openedx.frontend.slot.authoring.unitSidebar.v1`

### Slot Props

- `blockId: string` - the usage key of the unit being viewed or edited.
- `courseId: string` - the ID of the current course.
- `unitTitle: string` - the unit's display name.
- `xBlocks: { id: string; name: string; blockType: string }[]` - the components in the unit.
- `readOnly: boolean` - `true` if the user cannot edit the unit.
- `isUnitVerticalType: boolean` - whether the unit's category is `vertical`.
- `isSplitTestType: boolean` - whether the unit's category is `split_test`.

## Description

This slot holds the sidebar on the right of the unit page. It is not rendered for units from a legacy library. Its default content is the unit sidebar: with the new unit page design, the info, add and align pages, with the buttons that switch between them; otherwise the legacy sidebar, which holds the [Legacy Unit Sidebar slot](../LegacyUnitSidebarSlot/README.md).

The sidebar's pages come from `UnitSidebarPagesContext`, which the page provides above the slot. A slot layout can read it with `useUnitSidebarPagesContext()` and provide a changed copy to the widgets it renders, which is how a plugin adds a page (see the last example).

## Examples

### Wrapped with a dashed border (custom layout)

![The unit sidebar inside a dashed red border](./images/unit_sidebar_with_border.png)

To keep the default content but wrap it in extra markup, replace the slot's layout (not its widget). The layout receives the list of widgets, which includes the default content. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, LayoutOperationTypes, SiteConfig, footerApp, headerApp, shellApp, useWidgets,
+} from '@openedx/frontend-base';

-import { authoringApp } from '@openedx/frontend-app-authoring';
+import { authoringApp, courseAuthoringUnitSidebarSlotId } from '@openedx/frontend-app-authoring';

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
+          slotId: courseAuthoringUnitSidebarSlotId,
+          op: LayoutOperationTypes.REPLACE,
+          component: DashedBorderLayout,
+        },
+      ],
+    },
   ],
 };
```

### Added list of problem blocks

![The unit sidebar with an extra component listing the problem blocks](./images/unit_sidebar_with_problem_blocks_list.png)

To add a component below the default sidebar, append a widget that reads the slot's props:

```diff
-import { authoringApp } from '@openedx/frontend-app-authoring';
+import {
+  authoringApp, courseAuthoringUnitSidebarSlotId, type CourseAuthoringUnitSidebarSlotProps,
+} from '@openedx/frontend-app-authoring';

+const ProblemBlocks = ({ unitTitle, xBlocks }: CourseAuthoringUnitSidebarSlotProps) => (
+  <>
+    <h4 className="h4">{unitTitle}: Problem Blocks</h4>
+    <ul>
+      {xBlocks
+        .filter((block) => block.blockType === 'problem')
+        .map((block) => <li key={block.id}>{block.name}</li>)}
+    </ul>
+  </>
+);
+
+        {
+          slotId: courseAuthoringUnitSidebarSlotId,
+          id: 'org.example.widget.problemBlocks',
+          op: WidgetOperationTypes.APPEND,
+          component: ProblemBlocks,
+        },
```

To show it in place of the sidebar instead, use `op: WidgetOperationTypes.REPLACE` with `relatedId: 'defaultContent'`.

### Added sidebar page

On the legacy plugin framework, a plugin added a page to the sidebar by wrapping the default content in a new `UnitSidebarPagesContext.Provider`. Here, the plugin replaces the slot's layout with one that does the same around the widgets:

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
+  courseAuthoringUnitSidebarSlotId,
+  UnitSidebarPagesContext,
+  useUnitSidebarPagesContext,
+} from '@openedx/frontend-app-authoring';

+const AnalyticsPage = () => <p>Unit analytics</p>;
+
+const AnalyticsSidebarLayout = () => {
+  const widgets = useWidgets();
+  const sidebarPages = useUnitSidebarPagesContext();
+  const pages = useMemo(() => ({
+    ...sidebarPages,
+    analytics: {
+      component: AnalyticsPage,
+      icon: AutoGraph,
+      title: { id: 'example.analytics.title', defaultMessage: 'Analytics' },
+    },
+  }), [sidebarPages]);
+
+  return <UnitSidebarPagesContext.Provider value={pages}>{widgets}</UnitSidebarPagesContext.Provider>;
+};
+
+        {
+          slotId: courseAuthoringUnitSidebarSlotId,
+          op: LayoutOperationTypes.REPLACE,
+          component: AnalyticsSidebarLayout,
+        },
```
