# Unit page iframe bridge

The unit page shows the unit's blocks in an iframe that loads legacy Studio's `<cmsBaseUrl>/container_embed/<block id>` (`getIframeUrl()` in `utils.ts`). Legacy Studio's own edit modal opens in a second iframe, at `<cmsBaseUrl>/xblock/<block id>/action/edit` (`getLegacyEditModalUrl()`). Both pages are legacy Studio's, and both URLs stay built from `cmsBaseUrl`.

The page and the iframes talk with `window.postMessage()`. Every message is `{ type, payload }`, except where noted.

## Origins

In a frontend-base site this app is served from the site's origin, and the CMS from another one, so nothing here assumes the two are the same.

Incoming: `useIframeMessages()` and `useCmsMessageListener()` (`src/generic/hooks/`) act only on a message whose `event.origin` is the CMS origin (`getCmsOrigin()`). The page also sends two types to itself, to reuse a handler: `editXBlock`, which the unit header's Edit button posts to `window` (`useCourseUnit()` in `../hooks.tsx`), and `showMoveXBlockModal`, which the unit sidebar's Move action dispatches as a `MessageEvent` (`dispatchShowMoveXBlockModal()` in `../iframeEvents.ts`). Their listeners list them as `selfTypes`, so those two, and only those, are also taken when `event.source` is the page's own window (see `isMessageFrom()`). `useIframeBehavior()` acts only on a message from the iframe's own window, at the origin of the URL it loaded.

Outgoing: `sendMessageToIframe()` (`src/generic/hooks/context/iFrameContext.tsx`) posts to the iframe with the CMS origin as the target origin, never `'*'`, so the browser drops the message if the frame no longer shows a CMS page. A message to the page's own window targets the page's origin.

Studio posts to the page with `document.referrer` as the target origin. The iframes have `referrerPolicy="origin"`, so that is the page's origin.

## Studio to the page

Handled by `useMessageHandlers()` in `hooks/useMessageHandlers.tsx`, through `useIframeMessages()`. Senders are under `cms/static/js/` in `openedx-platform`.

| Type                                | Payload                          | Sent by                                                                           | Does                                                                                                |
| ----------------------------------- | -------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `newXBlockEditor`                   | `{ blockType, usageId }`         | Edit, for a type Studio knows this app edits (`views/pages/container.js`)         | `openXBlockEditor()`: this app's editor if it has one for the type, legacy Studio's modal otherwise |
| `editXBlock`                        | `{ id }`                         | Edit, for any other type; also the unit header's Edit button, page to itself      | `openXBlockEditor()`: this app's editor if it has one for the type, legacy Studio's modal otherwise |
| `handleRedirectToXBlockEditPage`    | `{ type, locator }`              | A new `html`, `video` or `problem` block                                          | `openXBlockEditor()`: this app's editor if it has one for the type, legacy Studio's modal otherwise |
| `closeXBlockEditorModal`            | `{}`                             | The legacy edit modal, on cancel (`views/modals/base_modal.js`, `edit_xblock.js`) | Closes the legacy modal                                                                             |
| `saveEditedXBlockData`              | `{}`                             | The legacy edit modal, on save (`views/modals/edit_xblock.js`)                    | Tells the iframe (`completeXBlockEditing`), reloads the unit                                        |
| `copyXBlock`                        | `{ usageId }`                    | Copy                                                                              | Copies the block to the clipboard                                                                   |
| `copyXBlockLegacy`                  | `{ usageId }`                    | Copy, inside a content experiment                                                 | Shows the "copying" notification                                                                    |
| `duplicateXBlock`                   | `{ blockType, usageId }`         | Duplicate                                                                         | Duplicates it, then tells the iframe (`completeXBlockDuplicating`)                                  |
| `deleteXBlock`                      | `{ usageId }`                    | Delete                                                                            | Opens the delete dialog; on delete, tells the iframe (`completeXBlockDeleting`)                     |
| `unlinkXBlock`                      | `{ usageId }`                    | Unlink                                                                            | Opens the unlink dialog                                                                             |
| `manageXBlockAccess`                | `{ usageId }`                    | Access settings                                                                   | Opens the access dialog; on save, tells the iframe (`completeManageXBlockAccess`)                   |
| `openManageTags`                    | `{ contentId }`                  | Manage tags                                                                       | Opens the tags sidebar page, or the tags drawer on the legacy design                                |
| `xblockSelected`                    | `{ contentId }`                  | A click on a block                                                                | Shows it in the sidebar                                                                             |
| `toggleCourseXBlockDropdown`        | `{ courseXBlockDropdownHeight }` | A block's menu opening or closing (`base.js`, `views/pages/container.js`)         | Adds that height to the iframe's                                                                    |
| `scrollToXBlock`                    | `{ scrollOffset }`               | After an edit or a duplicate                                                      | Scrolls the page by that much, debounced                                                            |
| `refreshPositions`                  | `{}`                             | A drag and drop (`views/container.js`)                                            | Reloads the unit                                                                                    |
| `refreshIframe`                     | `{}`                             | A legacy library block's settings (`xmodule/assets/library_content/`)             | Mounts the iframe again                                                                             |
| `addNewComponent`, `pasteComponent` | `{}`                             | Add, paste                                                                        | Shows the "adding" or "pasting" notification                                                        |
| `hideProcessingNotification`        | `{}`                             | The end of an add or paste                                                        | Reloads the unit, hides the notification                                                            |
| `studioAjaxError`                   | `{}`                             | A failed request in the iframe (`cms/js/main.js`)                                 | Shows the saving error alert                                                                        |

Handled elsewhere on the unit page, by `useCmsMessageListener()`: `handleViewXBlockContent` (`views/pages/container.js`), `handleViewGroupConfigurations` (same) and `showComponentTemplates` (`views/components/add_xblock.js`) in `../hooks.tsx`; `showSingleComponentPicker` (`add_xblock.js`) and `showMultipleComponentPicker` (`views/modals/select_v2_library_content.js`) in `../add-component/AddComponent.tsx`; `showMoveXBlockModal` (`views/pages/container.js`, and the page itself) in `../move-modal/hooks.tsx`; `showXBlockLibraryChangesPreview` (`views/pages/container.js`) in `../preview-changes/index.tsx`. `useScrollToLastPosition()` in `../hooks.tsx` also watches `plugin.resize` from the CMS origin.

Studio also sends `hideXBlockEditorModal` when a legacy modal hides. Nothing here handles it.

## Iframe to the page, by `useIframeBehavior()`

`src/generic/hooks/useIframeBehavior.tsx` also serves the library block previews (`LibraryBlock`), whose iframes show CMS or LMS pages.

| Message                                                 | Sent by                                                                                             | Does                                                      |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `{ type: 'plugin.resize', payload: { width, height } }` | `container_chromeless.html`, `xblock_v2/xblock_iframe.html`, the LMS's `courseware-chromeless.html` | Sets the iframe's height                                  |
| `{ type: 'xblock-scroll', offset }`                     | `views/pages/container.js`, in reply to `scrollToXBlock`                                            | Scrolls to the block                                      |
| `{ offset }`                                            | `container_chromeless.html`, `courseware-chromeless.html`, in reply to `{ hashName }`               | Scrolls to that offset                                    |
| `{ type: 'xblock-event', method, ... }`                 | `xblock_v2/xblock_iframe.html`                                                                      | Passes `runtime.notify()` events to `onBlockNotification` |
| `{ type: 'plugin.videoFullScreen', payload: { open } }` | No sender found in `openedx-platform`                                                               | Keeps the scroll position across a video's full screen    |

## The page to Studio

Sent with `sendMessageToIframe()`, handled by the listener in `views/pages/container.js` unless noted.

| Type                          | Payload                  | Sent when                                                                               |
| ----------------------------- | ------------------------ | --------------------------------------------------------------------------------------- |
| `refreshXBlock`               | `null`                   | An editor saved, a block was added, the unit was published: render again                |
| `completeXBlockEditing`       | `{ locator }`            | The legacy modal or a library sync saved a block                                        |
| `completeXBlockDuplicating`   | `{ courseKey, locator }` | A duplicate was made                                                                    |
| `completeXBlockDeleting`      | `{ locator }`            | A block was deleted (a one-off listener in `deleteComponent`)                           |
| `completeManageXBlockAccess`  | `{ locator }`            | Access settings were saved                                                              |
| `completeXBlockMoving`        | `{ locator }`            | A block was moved away: hide it                                                         |
| `rollbackMovedXBlock`         | `{ locator }`            | The move was undone: show it again                                                      |
| `addXBlock`                   | `{ data }`               | A block was created or pasted from the page                                             |
| `addSelectedComponentsToBank` | `{ selectedComponents }` | Library components were picked (handled in `views/modals/select_v2_library_content.js`) |
| `selectXBlock`                | `{ locator }`            | The sidebar shows a block                                                               |
| `clearSelection`              | `null`                   | The sidebar no longer shows one                                                         |

The tags drawer also posts to the iframe, after a save, so that the blocks show their new tags and tag count: `authoring.events.tags.updated` and `authoring.events.tags.count.updated`, described with the drawer's other messages in [its README](../../content-tags-drawer/README.md).

## Opening an editor

`openXBlockEditor(request: XBlockEditorRequest)`, inside `useMessageHandlers()`, is the one place a block's editor opens from the iframe. `XBlockEditorRequest` (`hooks/types.ts`) says which editor Studio asked for: `{ usageId, blockType, editor: 'authoring' }` for this app's, `{ usageId, editor: 'legacy' }` for legacy Studio's modal. Either way, this app's editor opens (through `handleEditXBlock(blockType, usageId)`) when `useXBlockEditors().hasBuiltInEditor()` says the site has one for the block's type, and legacy Studio's modal otherwise. For a legacy request, the course's opt-out flags count too; Studio asks for this app's editor only where they are on. So a block type whose editor widget a site has removed from the [XBlock Editor slot](../../slots/XBlockEditorSlot/README.md) gets legacy Studio's modal, including the types Studio asks this app to edit (`html`, `problem`, `video`, and `pdf` where the course uses the new PDF editor).

The add flows (`../add-component/AddComponent.tsx`, and the unit sidebar's Add page) ask the same question before they open an editor on the block they just created. Without an editor, they only create the block.
