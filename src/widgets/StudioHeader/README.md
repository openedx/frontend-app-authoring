# Studio Header

### App ID: `org.openedx.frontend.app.authoring.studioHeader`

The widgets that turn the shell's header into Studio's: the logo, the Courses, Libraries, Taxonomies and Admin tabs, the search button, and the help button. Authoring inserts them by default (see `src/slots.tsx`).

## When they show

Every widget below shows on Studio routes only: where a route role listed under the `provides` key `org.openedx.frontend.provides.authoring.studioRoles.v1` is active. Authoring lists its own root role, `org.openedx.frontend.role.authoring`, so they show on every Authoring page that has a header. The full-page editors and the pages legacy Studio loads in iframes have no header at all.

Another app puts its pages inside Studio by listing its own route roles under that key. It needs nothing from Authoring: the key is written out.

```ts
const app: App = {
  appId: 'org.example.app.reports',
  routes: [{ path: '/reports', handle: { roles: ['org.example.role.reports'] } /* ... */ }],
  provides: {
    'org.openedx.frontend.provides.authoring.studioRoles.v1': ['org.example.role.reports'],
  },
};
```

The help button is the exception: it shows on Authoring's own routes, as each app adds its own.

## Logo

### Widget IDs: `org.openedx.frontend.widget.authoring.studioLogo.v1`, `org.openedx.frontend.widget.authoring.studioMobileLogo.v1`

### Slot IDs (owned by the shell): `org.openedx.frontend.slot.header.desktopLeft.v1`, `org.openedx.frontend.slot.header.mobileCenter.v1`

Replace the shell's `org.openedx.frontend.widget.header.desktopLogo.v1` and `org.openedx.frontend.widget.header.mobileLogo.v1`. The site's logo (`headerLogoImageUrl`) with a "Studio" wordmark beside it, linking to Studio home.

## Tabs

### Widget IDs

| Tab        | Desktop                                                        | Mobile                                                               |
| ---------- | -------------------------------------------------------------- | -------------------------------------------------------------------- |
| Courses    | `org.openedx.frontend.widget.authoring.studioCoursesTab.v1`    | `org.openedx.frontend.widget.authoring.studioMobileCoursesTab.v1`    |
| Libraries  | `org.openedx.frontend.widget.authoring.studioLibrariesTab.v1`  | `org.openedx.frontend.widget.authoring.studioMobileLibrariesTab.v1`  |
| Taxonomies | `org.openedx.frontend.widget.authoring.studioTaxonomiesTab.v1` | `org.openedx.frontend.widget.authoring.studioMobileTaxonomiesTab.v1` |
| Admin      | `org.openedx.frontend.widget.authoring.studioAdminTab.v1`      | `org.openedx.frontend.widget.authoring.studioMobileAdminTab.v1`      |

### Slot IDs (owned by the shell): `org.openedx.frontend.slot.header.primaryLinks.v1` (desktop), `org.openedx.frontend.slot.header.mobileMenuLinks.v1` (mobile)

The shell's mobile layout does not show the primary links, so each tab is a widget in each layout. The four `studioMobile*Tab` widgets exist only for that reason, and go away once the shell's mobile layout shows the primary links.

| Tab        | Goes to                                                                    | Current on                                         | Shown                                                                                                                                                          |
| ---------- | -------------------------------------------------------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Courses    | Studio home (`org.openedx.frontend.role.studioHome`)                       | Studio home, and every page of a course            | always                                                                                                                                                         |
| Libraries  | the library list (`org.openedx.frontend.role.studioLibraries`)             | the library list, and every page of a library      | when Studio has libraries enabled                                                                                                                              |
| Taxonomies | the taxonomy list (`org.openedx.frontend.role.studioTaxonomies`)           | the taxonomy list, and every page of a taxonomy    | when `ENABLE_TAGGING_TAXONOMY_PAGES` is on                                                                                                                     |
| Admin      | the Admin Console (`org.openedx.frontend.role.adminConsole`), in a new tab | the Admin Console, once it shows the Studio chrome | when the site resolves the Admin Console's role, the `authz.enable_course_authoring` waffle flag is on, and the user can view a team on some course or library |

The current tab carries `aria-current="page"`. A tab whose destination's role does not resolve is not shown.

Each tab element has a stable `id`: `studio-tab-courses`, `studio-tab-libraries`, `studio-tab-taxonomies` and `studio-tab-admin` on desktop, and `studio-mobile-tab-...` in the mobile menu.

## Search

### Widget IDs: `org.openedx.frontend.widget.authoring.studioSearch.v1` (desktop), `org.openedx.frontend.widget.authoring.studioMobileSearch.v1` (mobile)

### Slot IDs (owned by the shell): `org.openedx.frontend.slot.header.desktopRight.v1` (desktop), `org.openedx.frontend.slot.header.mobileRight.v1` (mobile)

An icon button that opens the content search, in a modal. On a course's pages (where `org.openedx.frontend.role.authoringCourse` is active) the search starts scoped to that course, and the user can widen it to all courses. Elsewhere it searches all courses. Following a result closes the modal and goes to the result's page.

The button sits on the header's right side, where the shell's layouts put icon buttons: before the secondary links on desktop, and before the user menu on mobile, where it is always in view.

Shown when `MEILISEARCH_ENABLED` is on. That key is not one of the site config's own: the LMS delivers it as part of `commonAppConfig`, from its `MFE_CONFIG`.

The modal loads the first time the button is pressed, in a chunk of its own.

Each button has a stable `id`: `studio-search-button` on desktop, and `studio-mobile-search-button` on mobile.

## Help

### Widget ID: `org.openedx.frontend.widget.header.help.v1`

### Slot ID (owned by the shell): `org.openedx.frontend.slot.header.secondaryLinks.v1`

The shell's help button, added with `helpButtonSlotOperation` on Authoring's routes (condition: `org.openedx.frontend.role.authoring` active). It links to `SUPPORT_URL` from Authoring's app config, and renders nothing when that is not set.

## A widget of your own

These widgets render in the shell's header, outside Authoring's pages, so each wraps itself in `AuthoringWidgetProviders`, which the package exports. A widget of another package that renders outside Authoring's pages and uses Authoring's components or data does the same. It makes Authoring the current app, so `useAppConfig()` reads Authoring's config; it registers Authoring's query defaults on the shell's query client; and it loads Authoring's stylesheet. It does not provide the toasts or the Studio sign-in handling that Authoring's pages get. Load it lazily, with the widget's component, since it imports the stylesheet. The [course bar's README](../CourseBar/README.md) has an example.

## Examples

### Remove a tab

The diff below is against this package's `site.config.dev.tsx`. It removes the Taxonomies tab from both layouts.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';

 import { authoringApp } from './src';

 import '@openedx/frontend-base/shell/style';

 const siteConfig: SiteConfig = {
@@
   apps: [
     shellApp,
     headerApp,
     footerApp,
     authoringApp,
+    {
+      appId: 'org.example.app.noTaxonomiesTab',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.header.primaryLinks.v1',
+          op: WidgetOperationTypes.REMOVE,
+          relatedId: 'org.openedx.frontend.widget.authoring.studioTaxonomiesTab.v1',
+        },
+        {
+          slotId: 'org.openedx.frontend.slot.header.mobileMenuLinks.v1',
+          op: WidgetOperationTypes.REMOVE,
+          relatedId: 'org.openedx.frontend.widget.authoring.studioMobileTaxonomiesTab.v1',
+        },
+      ],
+    },
   ],
```
