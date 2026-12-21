# Outline Sidebar

### App ID: `org.openedx.frontend.app.authoring.outlineSidebar`

### Slot ID: `org.openedx.frontend.slot.authoring.outlineSidebar.v1`

The course outline sidebar's built-in pages: Info, Add, Align and Help, each a widget in the [Course Authoring Outline Sidebar slot](../../slots/CourseAuthoringOutlineSidebarSlot/README.md), with its button described by the widget's options. Authoring inserts them by default (see `src/slots.tsx`). The app and its app and widget IDs are exported from `@openedx/frontend-app-authoring/widgets`.

| Page  | Widget ID                                                          | Page key |
| ----- | ------------------------------------------------------------------ | -------- |
| Info  | `org.openedx.frontend.widget.authoring.outlineSidebarInfoPage.v1`  | `info`   |
| Add   | `org.openedx.frontend.widget.authoring.outlineSidebarAddPage.v1`   | `add`    |
| Align | `org.openedx.frontend.widget.authoring.outlineSidebarAlignPage.v1` | `align`  |
| Help  | `org.openedx.frontend.widget.authoring.outlineSidebarHelpPage.v1`  | `help`   |

Which of them show is up to the outline page: see the slot's README. The pages' code loads with the outline page's own, the first time a page shows. The slot's README shows how a site removes, replaces, renames or adds a page.
