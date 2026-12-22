# Studio Footer

### App ID: `org.openedx.frontend.app.authoring.studioFooter`

The widgets that turn the shell's footer into Studio's: the "Looking for help with Studio?" panel, and the accessibility and LMS links. Authoring inserts them by default (see `src/slots.tsx`).

## When they show

On Studio routes only: where a route role listed under the `provides` key `org.openedx.frontend.provides.authoring.studioRoles.v1` is active. Authoring lists its own root role, `org.openedx.frontend.role.authoring`, so they show on every Authoring page that has a footer. The full-page editors and the pages legacy Studio loads in iframes have no footer at all. See the [Studio Header's README](../StudioHeader/README.md) for how another app puts its pages inside Studio.

## Help panel

### Slot ID (owned by the shell): `org.openedx.frontend.slot.footer.desktopTop.v1`

The shell lays this slot out as a button across the top of the footer that reveals the widgets in it. On Studio routes, Authoring sets the button's label to "Looking for help with Studio?" (a layout option of the slot, `label`) and adds the links below. A site that sets its own `label` after Authoring's app in its config relabels the button. Elsewhere, Authoring adds nothing to the slot, so the shell draws no button unless another app puts something in it.

| Link                    | Widget ID                                                             | Element `id`                     | Goes to                                                 | Shown                       |
| ----------------------- | --------------------------------------------------------------------- | -------------------------------- | ------------------------------------------------------- | --------------------------- |
| Open edX Educators Docs | `org.openedx.frontend.widget.authoring.studioFooterHelpDocs.v1`       | `studio-footer-help-docs`        | the "build a course" quickstart on `docs.openedx.org`   | always                      |
| Open edX Demo Course    | `org.openedx.frontend.widget.authoring.studioFooterHelpDemoCourse.v1` | `studio-footer-help-demo-course` | the Open edX demo course on the Open edX training site  | always                      |
| Contact us              | `org.openedx.frontend.widget.authoring.studioFooterHelpContact.v1`    | `studio-footer-help-contact`     | `mailto:` the `SUPPORT_EMAIL` of Authoring's app config | when `SUPPORT_EMAIL` is set |

They are small buttons, as in the legacy Studio footer, and open in the same tab.

## Links

### Slot ID (owned by the shell): `org.openedx.frontend.slot.footer.desktopCenterLink1.v1`

Appended to the first of the shell footer's four link columns, without a label of Authoring's: the column keeps whatever label the site gives it.

| Link                                | Widget ID                                                            | Element `id`                  | Goes to                                                                  | Shown                                  |
| ----------------------------------- | -------------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------ | -------------------------------------- |
| Accessibility Accommodation Request | `org.openedx.frontend.widget.authoring.studioFooterAccessibility.v1` | `studio-footer-accessibility` | Authoring's accessibility page (`/accessibility` under Authoring's root) | when `ENABLE_ACCESSIBILITY_PAGE` is on |
| LMS                                 | `org.openedx.frontend.widget.authoring.studioFooterLms.v1`           | `studio-footer-lms`           | the site's `lmsBaseUrl`                                                  | always                                 |

What the legacy Studio footer had besides these is not here: the Terms of Service and Privacy Policy links and the copyright line belong in a site's footer, once, for every app.

## Examples

### Remove a link

The diff below is against this package's `site.config.dev.tsx`. It removes the demo course from the help panel.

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
+      appId: 'org.example.app.noDemoCourseLink',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.footer.desktopTop.v1',
+          op: WidgetOperationTypes.REMOVE,
+          relatedId: 'org.openedx.frontend.widget.authoring.studioFooterHelpDemoCourse.v1',
+        },
+      ],
+    },
   ],
```
