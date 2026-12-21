# XBlock Editor Slot

### Slot ID: `org.openedx.frontend.slot.authoring.xblockEditor.v1`

### Slot Props

- `blockType: string` - the type of the block to edit: `html`, `problem`, ...
- `blockId: string` - the block's usage key, or `''` to create a block of `blockType` on Save.
- `learningContextId: string` - the key of the course or library the block is in.
- `onCancel: () => void` - call it when the author leaves without saving, after any unsaved-changes prompt.
- `onSave: (result?: unknown) => void` - call it once the block is saved, with the save's response body if there is one.
- `extraProps: Record<string, any>` - hints from whoever opened the editor, such as the problem editor's `problemType`. Empty when there are none.

## Description

This slot holds a block's editor, wherever Authoring opens one: the unit page, the library, the custom pages and the standalone editor page. Around it, Authoring provides the editor context (`useEditorContext()`: the block, its learning context, and whether to create it) and an error boundary.

Each editor is a widget, and its role says which block type it edits: `org.openedx.frontend.role.authoring.xblockEditor.<blockType>`, which `xblockEditorRole(blockType)` builds. A widget's options (`XBlockEditorWidgetOptions`, set with a widget options operation on its ID) may say `needsExistingBlock: true`: the block must exist before the editor opens, so the add flows create it first.

The slot's layout shows the widget with the role for `blockType`. When several widgets have it, it shows the last one only: a site's operations come after its apps', so a widget a site appends with the role of a built-in editor takes over from it. With none, it shows the default content (widget ID `defaultContent`): the block in an iframe. For a library block, that is the block's own editor, its `studio_view`. For a course block, it is only what a learner sees, from the LMS, with no way to save: so the unit page never opens the slot for a course block whose type has no editor (see below). A block yet to be created has no `studio_view`, so then it shows nothing.

Authoring's built-in editors:

| Block type      | Widget ID                                                    | README                                                           |
| --------------- | ------------------------------------------------------------ | ---------------------------------------------------------------- |
| `html`          | `org.openedx.frontend.widget.authoring.textEditor.v1`        | [Text Editor](../../widgets/TextEditor/README.md)                |
| `problem`       | `org.openedx.frontend.widget.authoring.problemEditor.v1`     | [Problem Editor](../../widgets/ProblemEditor/README.md)          |
| `video`         | `org.openedx.frontend.widget.authoring.videoEditor.v1`       | [Video Editor](../../widgets/VideoEditor/README.md)              |
| `video_upload`  | `org.openedx.frontend.widget.authoring.videoUploadEditor.v1` | [Video Upload Editor](../../widgets/VideoUploadEditor/README.md) |
| `video_gallery` | `org.openedx.frontend.widget.authoring.videoGallery.v1`      | [Video Editor](../../widgets/VideoEditor/README.md)              |
| `pdf`           | `org.openedx.frontend.widget.authoring.pdfEditor.v1`         | [PDF Editor](../../widgets/PdfEditor/README.md)                  |
| `games`         | `org.openedx.frontend.widget.authoring.gamesEditor.v1`       | [Games Editor](../../widgets/GamesEditor/README.md)              |

Two of these are not block types, but steps of the video flow, edited in the slot like the blocks: `video_upload`, the upload step of the standalone route and of the gallery, and `video_gallery`, the course's video gallery. `VideoSelectorPage` shows the gallery, in the editor context of the `video` block it picks a video for. On the gallery's own route it passes no `onSave` or `onCancel`: the [Video Editor](../../widgets/VideoEditor/README.md) README says what the gallery does then.

On the unit page and in its add flows, a block type counts as having an editor here only while a widget with its role is in the slot. So removing a built-in editor's widget is all it takes for the unit page to go back to legacy Studio's editor for that block type: Edit opens legacy Studio's modal, even for the types Studio asks this app to edit (`html`, `problem`, `video`, and `pdf` where the course uses the new PDF editor), and adding a block of that type creates it without opening an editor. The standalone editor page (`/course/:courseId/editor/:blockType/:blockId`, which legacy Studio links to) opens the slot whatever the block type, as it did before the move to frontend-base for a block type with no editor here: for a course block, it shows the default content.

To change how the editor is picked, replace the slot's layout: the replacement receives the widgets (`useWidgets()`, with `byRole()` or `byId()` to pick one) and the slot's props (`useSlotContext()`). To replace the default content, replace the `defaultContent` widget with one under the same ID.

## Examples

### Removed editor

Add the following to your site config to remove the Games editor. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';

 import { authoringApp } from '@openedx/frontend-app-authoring';

 const siteConfig: SiteConfig = {
   // ...
   apps: [
     shellApp,
     headerApp,
     footerApp,
     authoringApp,
+    {
+      appId: 'org.example.app.noGamesEditor',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.xblockEditor.v1',
+          op: WidgetOperationTypes.REMOVE,
+          relatedId: 'org.openedx.frontend.widget.authoring.gamesEditor.v1',
+        },
+      ],
+    },
   ],
 };
```

### Replaced editor

Replace the Text editor with an editor of your own, built as the one in the next example. The replacement gets the role of the block type it edits: without it, the slot would not show it for `html` blocks, and the unit page would treat them as having no editor here. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
-import { authoringApp } from '@openedx/frontend-app-authoring';
+import {
+  EnvironmentTypes, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';
+import { authoringApp, xblockEditorRole } from '@openedx/frontend-app-authoring';
+
+import MyTextEditor from './MyTextEditor';

 const siteConfig: SiteConfig = {
   // ...
   apps: [
     shellApp,
     headerApp,
     footerApp,
     authoringApp,
+    {
+      appId: 'org.example.app.myTextEditor',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.xblockEditor.v1',
+          op: WidgetOperationTypes.REPLACE,
+          relatedId: 'org.openedx.frontend.widget.authoring.textEditor.v1',
+          id: 'org.example.widget.myTextEditor',
+          role: xblockEditorRole('html'),
+          component: MyTextEditor,
+        },
+      ],
+    },
   ],
 };
```

A `REPLACE` does not carry over the replaced widget's role or options: the replacement sets its own. To load the replacement's code only when it first shows, add it with `xblockEditorApp()` instead, as the next example does: the slot shows the last widget with the role, so it takes over from the Text editor, which you may then remove as the first example removes the Games editor.

### An editor for another block type

Edit `drag-and-drop-v2` blocks with an editor of your own. The editor gets the slot's props; it saves the block however it needs to, then calls `onSave`, or `onCancel` to leave without saving. Put it in a module of its own:

```tsx
// DragAndDropEditor.tsx
import type { XBlockEditorSlotProps } from '@openedx/frontend-app-authoring';

const DragAndDropEditor = ({ blockId, onCancel, onSave }: XBlockEditorSlotProps) => {
  const save = () => {
    // Save the block here, then:
    onSave();
  };
  return (
    <div role="dialog" aria-label="Drag and drop editor">
      <p>Editing {blockId}</p>
      <button type="button" onClick={onCancel}>Cancel</button>
      <button type="button" onClick={save}>Save</button>
    </div>
  );
};

export default DragAndDropEditor;
```

Then add its app to your site config. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { authoringApp } from '@openedx/frontend-app-authoring';
+import { authoringApp, xblockEditorApp } from '@openedx/frontend-app-authoring';

 const siteConfig: SiteConfig = {
   // ...
   apps: [
     shellApp,
     headerApp,
     footerApp,
     authoringApp,
+    xblockEditorApp({
+      appId: 'org.example.app.dragAndDropEditor',
+      widgetId: 'org.example.widget.dragAndDropEditor',
+      blockType: 'drag-and-drop-v2',
+      needsExistingBlock: true,
+      load: () => import('./DragAndDropEditor'),
+    }),
   ],
 };
```

`xblockEditorApp()` builds the app as Authoring builds its own editors': it adds the widget to this slot with the block type's role, `xblockEditorRole('drag-and-drop-v2')`, and with `needsExistingBlock: true`, a widget options operation that says so. A site may also write those out by hand, as slot operations. The editor's code loads only when it first shows, in a chunk of its own. Meanwhile, a modal with a spinner holds its place, as Authoring's editors are modals; an editor that shows in the page, or in a modal of its host's, passes `modal: false` to get only the spinner.

`needsExistingBlock: true` here because this editor only edits existing blocks: without it, the library's Add Content would open it with `blockId: ''` to create one.
