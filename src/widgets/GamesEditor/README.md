# Games Editor

### App ID: `org.openedx.frontend.app.authoring.gamesEditor`

### Widget ID: `org.openedx.frontend.widget.authoring.gamesEditor.v1`

### Slot ID: `org.openedx.frontend.slot.authoring.xblockEditor.v1`

The Games editor, for `games` blocks: flashcards and matching games. It saves through the block's own handlers, so its widget options say `needsExistingBlock: true`: the add flows create the block before opening it.

The editor is a widget in the [XBlock Editor slot](../../slots/XBlockEditorSlot/README.md), and its role, `org.openedx.frontend.role.authoring.xblockEditor.games`, makes it the editor for the `games` block type. Authoring inserts it by default (see `src/slots.tsx`). Its code loads the first time it shows, in a chunk of its own (`authoring-editor-games`).

It is also the model for an editor of a block type Authoring knows nothing about: one widget with the block type's role, saving through the block's own handlers rather than through Authoring's save, which only knows the built-in block types. The second example below follows the same pattern.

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

What authors then get, in a course with the `games` advanced module:

- On the unit page, Edit on a games block opens legacy Studio's editor modal for it, the block's own `studio_view`, as for any block type without an editor here.
- Add > Advanced > Games adds the block to the unit without opening an editor. Its Edit button then opens the same modal.
- Where this app's editor still opens on a games block (the standalone editor page, `/course/:courseId/editor/games/:blockId`), it shows the slot's default content: for a course block, only what a learner sees, with no way to save.

### An editor for a block type of your own

Edit the blocks of an XBlock of your own (here `quiz_cards`) with an editor you ship. It works like the Games editor: the block must exist before the editor opens (`needsExistingBlock: true`), the editor saves through one of the block's own handlers, then calls `onSave` with the handler's response, or `onCancel` to leave without saving. Authoring then closes the editor and refreshes the block where it shows.

The editor, in a module of its own. It gets the slot's props:

```tsx
// QuizCardsEditor.tsx
import { useState } from 'react';
import { getAuthenticatedHttpClient, getSiteConfig } from '@openedx/frontend-base';

import type { XBlockEditorSlotProps } from '@openedx/frontend-app-authoring';

// A course block's handler. In a library, the server issues handler URLs instead: see the Games editor's
// `data/api.ts`.
const handlerUrl = (blockId: string, handlerName: string) =>
  `${getSiteConfig().cmsBaseUrl}/xblock/${blockId}/handler/${handlerName}`;

const QuizCardsEditor = ({ blockId, onCancel, onSave }: XBlockEditorSlotProps) => {
  const [title, setTitle] = useState('');
  const save = async () => {
    const { data } = await getAuthenticatedHttpClient().post(handlerUrl(blockId, 'save_settings'), { title });
    onSave(data);
  };
  return (
    <div role="dialog" aria-label="Quiz cards editor">
      <label>
        Title
        <input value={title} onChange={(event) => setTitle(event.target.value)} />
      </label>
      <button type="button" onClick={onCancel}>Cancel</button>
      <button type="button" onClick={save}>Save</button>
    </div>
  );
};

export default QuizCardsEditor;
```

Its app, in your site config:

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
+      appId: 'org.example.app.quizCardsEditor',
+      widgetId: 'org.example.widget.quizCardsEditor',
+      blockType: 'quiz_cards',
+      needsExistingBlock: true,
+      load: () => import('./QuizCardsEditor'),
+    }),
   ],
 };
```

`xblockEditorApp()` builds the app as Authoring builds its own editors': it adds the widget to the slot `org.openedx.frontend.slot.authoring.xblockEditor.v1`, with the block type's role, `xblockEditorRole('quiz_cards')`, and with `needsExistingBlock: true`, a widget options operation that says so. A site may also write those out by hand, as slot operations. The editor's code loads only when it first shows, in a chunk of its own, so it adds nothing to the pages that never open it.

The unit page then opens this editor for `quiz_cards` blocks, and Add > Advanced creates the block first, then opens it.
