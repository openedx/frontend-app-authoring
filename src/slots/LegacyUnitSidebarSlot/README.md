# Legacy Unit Sidebar Slot

### Slot ID: `org.openedx.frontend.slot.authoring.legacyUnitSidebar.v1`

### Slot Props

- `blockId: string` - the usage key of the unit being viewed or edited.
- `courseId: string` - the ID of the current course.
- `unitTitle: string` - the unit's display name.
- `xBlocks: { id: string; name: string; blockType: string }[]` - the components in the unit.
- `readOnly: boolean` - `true` if the user cannot edit the unit.

## Description

This slot holds the sections of the legacy unit sidebar: publish controls, tags (when tagging is enabled) and location. It only renders when the new unit page design is off and the unit is a `vertical`. It does not hold the split test section, which follows it.

> [!IMPORTANT]
> This slot goes away with the legacy sidebar. Use the [Course Authoring Unit Sidebar slot](../CourseAuthoringUnitSidebarSlot/README.md) (`unitSidebar`) for new plugins: it holds the whole sidebar, legacy or not, for every kind of unit.

## Examples

### Wrapped with a dashed border (custom layout)

![The unit sidebar inside a dashed red border](../CourseAuthoringUnitSidebarSlot/images/unit_sidebar_with_border.png)

To keep the default content but wrap it in extra markup, replace the slot's layout (not its widget). The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, LayoutOperationTypes, SiteConfig, footerApp, headerApp, shellApp, useWidgets,
+} from '@openedx/frontend-base';

-import { authoringApp } from '@openedx/frontend-app-authoring';
+import { authoringApp, legacyUnitSidebarSlotId } from '@openedx/frontend-app-authoring';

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
+          slotId: legacyUnitSidebarSlotId,
+          op: LayoutOperationTypes.REPLACE,
+          component: DashedBorderLayout,
+        },
+      ],
+    },
   ],
 };
```

### Added list of problem blocks

![The unit sidebar with an extra component listing the problem blocks](../CourseAuthoringUnitSidebarSlot/images/unit_sidebar_with_problem_blocks_list.png)

```diff
-import { authoringApp } from '@openedx/frontend-app-authoring';
+import {
+  authoringApp, legacyUnitSidebarSlotId, type LegacyUnitSidebarSlotProps,
+} from '@openedx/frontend-app-authoring';

+const ProblemBlocks = ({ unitTitle, xBlocks }: LegacyUnitSidebarSlotProps) => (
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
+          slotId: legacyUnitSidebarSlotId,
+          id: 'org.example.widget.problemBlocks',
+          op: WidgetOperationTypes.APPEND,
+          component: ProblemBlocks,
+        },
```
