# Pages legacy Studio frames

Legacy Studio shows three of this app's pages in an iframe, inside one of its own modals: the two component pickers, to add library content to a course, and the preview of a library block's changes. This is their contract with legacy Studio. The code that frames them is in `openedx-platform`, under `cms/`. A fourth framed page, the tags drawer, is described in [its own README](../../content-tags-drawer/README.md).

## Where legacy Studio finds them

Legacy Studio builds each URL on its `COURSE_AUTHORING_MICROFRONTEND_URL` setting (`get_course_authoring_url()` in `cms/djangoapps/contentstore/utils.py`, which an org can override in its site configuration). In a frontend-base site this app's routes sit under `/authoring`, so the setting must be the site's URL with `/authoring` at the end.

| Route                              | URL legacy Studio loads                                                                                        | Built by                                                                                                                                                           | Route role           |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------- |
| `component-picker`                 | `<mfe>/component-picker?variant=published`                                                                     | `get_library_content_picker_url()` in `contentstore/utils.py`, passed to the unit page as `libraryContentPickerUrl` and opened by `views/components/add_xblock.js` | `authoringEmbedRole` |
| `component-picker/multiple`        | `<mfe>/component-picker/multiple?variant=published`                                                            | `showSelectV2LibraryContent()` in `static/js/views/pages/container.js`                                                                                             | `authoringEmbedRole` |
| `legacy/preview-changes/:usageKey` | `<mfe>/legacy/preview-changes/<library block key>?old=<synced version>&downstream_block_id=<course block key>` | `getContentHtml()` in `static/js/views/modals/preview_v2_library_changes.js`                                                                                       | `authoringEmbedRole` |

Query parameters:

- `variant`: `published` shows only published library content, with a banner that says so. Anything else, or none, shows drafts too (`ComponentPicker`, `../component-picker/ComponentPicker.tsx`).
- `old`: the library block's version the course copy was synced from, compared against the published version. Not a number, or missing: the published version.
- `downstream_block_id`: the course block, sent since `openedx-platform` #39107 (not in Verawood). This page does not read it: legacy Studio's own modal uses the same key for its Accept and Ignore buttons.

The route role is `org.openedx.frontend.role.authoringEmbed`, which `providesChromelessRolesId` lists: the shell shows these pages without its header and footer. Each page sets its own document title and renders one `main`.

When legacy Studio's unit page is itself shown inside this app's unit page (`container_chromeless.html`, with `isIframeEmbed`), Studio does not frame these pages: it asks this app's unit page to open its own picker or preview (`showSingleComponentPicker`, `showMultipleComponentPicker` and `showXBlockLibraryChangesPreview`, see `src/course-unit/xblock-container-iframe/README.md`). In `openedx-platform`, `container_chromeless.html` became the only legacy unit page when the standalone one, `container.html`, was removed (#38985, after the Verawood release), so on later releases legacy Studio no longer frames these routes. Verawood still frames them from `container.html`.

## Messages to legacy Studio

The pickers tell legacy Studio what was picked with `window.parent.postMessage()`, through the default `onComponentSelected` and `onChangeComponentSelection` handlers of `ComponentPicker` and `LibraryAndComponentPicker`. The target origin is the CMS origin (`getCmsOrigin()` from `src/generic/hooks`, built from the site's `cmsBaseUrl`), never `'*'`: the browser drops the message when the frame's parent is not a CMS page. Legacy Studio's listeners check only `event.data.type`, not the origin.

| Type                      | Fields                                                               | Sent by                                                      | Legacy Studio                                                                                                                                                                                                        |
| ------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pickerComponentSelected` | `usageKey` (the library block's key), `category` (its block type)    | `component-picker`, when a component is added                | `views/components/add_library_content.js`: closes the modal and creates the block in the unit, as `{ library_content_key: usageKey, category }`                                                                      |
| `pickerSelectionChanged`  | `selections`: every selected component, as `{ usageKey, blockType }` | `component-picker/multiple`, on each change to the selection | `views/modals/select_v2_library_content.js`: keeps the list, and enables its "Add selected components" button while the list is not empty. On that button, it adds each component to the problem bank, one at a time |

The same modal in `select_v2_library_content.js` also listens for `addSelectedComponentsToBank`, which this app's unit page sends to its iframe, not the picker.

The change preview sends no message: legacy Studio's modal has its own Accept, Ignore and Cancel buttons, which call the platform's API (`/api/contentstore/v2/downstreams/<course block key>/sync`) directly.

Inside this app, the library pages, the unit page and the outline render the pickers with handlers of their own, so they send nothing to `window.parent`.
