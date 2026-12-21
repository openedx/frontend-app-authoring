# Tags drawer

`ContentTagsDrawer` shows the tags on a piece of content (a course block, a course, a library item) and edits them. This app renders it inside its own pages: the outline, the unit page and the library sidebars, which pass `onClose` or use `variant="component"`. It is also a page of its own, which legacy Studio shows in an iframe. This is that page's contract with legacy Studio. The code on the other side is in `openedx-platform`, under `cms/`.

## The framed page

| Route                                  | Page                                   | Route role           |
| -------------------------------------- | -------------------------------------- | -------------------- |
| `tagging/components/widget/:contentId` | `ContentTagsDrawerPage` (`src/pages/`) | `authoringEmbedRole` |

The page sets the document title and renders the one `main` around the drawer. Like the taxonomy pages, the route is not found while `ENABLE_TAGGING_TAXONOMY_PAGES` is off.

Legacy Studio builds the URL with `get_taxonomy_tags_widget_url()` in `cms/djangoapps/contentstore/utils.py`, on its `COURSE_AUTHORING_MICROFRONTEND_URL` setting (in a frontend-base site, the site's URL with `/authoring` at the end, as for the [pages legacy Studio frames](../library-authoring/legacy-integration/README.md)), and adds the content ID. `TaggingDrawerUtils.openDrawer()` (`cms/static/js/views/utils/tagging_drawer_utils.js`) loads it in an iframe inside the page's `#manage-tags-drawer` element.

Only the legacy unit page, `container.html`, has that element (the legacy outline, which had one too, was removed before Verawood). It was removed from `openedx-platform` in #38985, after the Verawood release, so on later releases nothing frames this route: inside this app's unit page, legacy Studio's blocks ask the page to open its own drawer instead (`openManageTags`, see `src/course-unit/xblock-container-iframe/README.md`). Verawood still frames it from `container.html`.

## Messages to legacy Studio

Every message names the CMS origin (`getCmsOrigin()` from `src/generic/hooks`, built from the site's `cmsBaseUrl`) as its target origin, never `'*'`: the browser drops a message whose recipient is not a CMS page.

| Message                                                                       | Sent by                                                       | To                                                                   | Legacy Studio                                                                                                                                                          |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `'closeManageTagsDrawer'` (a string)                                          | The framed page, on Close or Escape (`ContentTagsDrawer.tsx`) | `window.parent`                                                      | `tagging_drawer_utils.js` closes the drawer. It does not check the origin.                                                                                             |
| `{ type: 'authoring.events.tags.updated', data: { contentId, taxonomies } }`  | Any drawer, after a save (`useContentTaxonomyTagsUpdater()`)  | The unit page's iframe (`xblock-iframe`), and `window.top` if framed | `views/pages/container_subviews.js` shows the block's new tags, if `event.origin` is the origin of the block's `course_authoring_url`                                  |
| `{ type: 'authoring.events.tags.count.updated', data: { contentId, count } }` | The same                                                      | The same                                                             | `views/tag_count.js` (rendered by `studio_xblock_wrapper.html`) shows the block's new tag count, if `event.origin` is the origin of the block's `course_authoring_url` |

The two update messages are for legacy Studio's markup only: this app's own pages show tags and counts from queries that a save refreshes. Inside this app's unit page, the blocks in the iframe are legacy Studio's, so they get the messages. `window.top` gets them only when the drawer is framed (on Verawood, by `container.html`, whose blocks are in the page itself): unframed, `window.top` is this app's own page. With neither recipient, nothing is fetched or sent.
