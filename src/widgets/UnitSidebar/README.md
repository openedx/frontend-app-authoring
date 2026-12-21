# Unit Sidebar

### App ID: `org.openedx.frontend.app.authoring.unitSidebar`

### Slot ID: `org.openedx.frontend.slot.authoring.unitSidebar.v1`

The unit page sidebar's built-in pages, with the new unit page design: Info, Add and Align, each a widget in the [Course Authoring Unit Sidebar slot](../../slots/CourseAuthoringUnitSidebarSlot/README.md), with its button described by the widget's options. Authoring inserts them by default (see `src/slots.tsx`). The app and its app and widget IDs are exported from `@openedx/frontend-app-authoring/widgets`.

| Page  | Widget ID                                                       | Page key |
| ----- | --------------------------------------------------------------- | -------- |
| Info  | `org.openedx.frontend.widget.authoring.unitSidebarInfoPage.v1`  | `info`   |
| Add   | `org.openedx.frontend.widget.authoring.unitSidebarAddPage.v1`   | `add`    |
| Align | `org.openedx.frontend.widget.authoring.unitSidebarAlignPage.v1` | `align`  |

Which of them show, and when the Add page is disabled, is up to the unit page: see the slot's README. The pages' code loads with the unit page's own, the first time a page shows. The slot's README shows how a site removes, replaces, renames or adds a page.
