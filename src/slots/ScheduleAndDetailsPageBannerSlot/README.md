# Schedule & Details Page Banner Slot

### Slot ID: `org.openedx.frontend.slot.authoring.scheduleAndDetailsPageBanner.v1`

### Slot Props

- `courseId: string` - the ID of the current course.
- `show: boolean` - whether the banner is shown.
- `onDismiss: () => void` - dismisses the banner.
- `lmsLinkForAboutPage?: string` - the URL of the course's About page, as the backend gives it (the LMS, the catalog or a marketing site).
- `courseDisplayName?: string` - the course's display name.
- `platformName?: string` - the platform name, as the backend gives it.
- `isEditable?: boolean` - whether the user can edit the Schedule & Details page.

## Description

This slot renders at the end of the "Basic information" section of the Schedule & Details page. Its default content is a dismissible Paragon `PageBanner` with a message about promoting the course.

## Examples

### Replaced banner message

![A custom page banner message](./screenshot_custom_banner_msg.png)

Add the following to your site config to replace the default banner with a custom message. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';

 import { authoringApp } from '@openedx/frontend-app-authoring';

+const CustomBanner = () => (
+  <>
+    <h4 className="text-black">Custom Banner Title</h4>
+    <span className="text text-gray-700 text-left">This message was added through the page banner slot.</span>
+  </>
+);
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
+          slotId: 'org.openedx.frontend.slot.authoring.scheduleAndDetailsPageBanner.v1',
+          id: 'org.example.widget.customBanner',
+          op: WidgetOperationTypes.REPLACE,
+          relatedId: 'defaultContent',
+          component: CustomBanner,
+        },
+      ],
+    },
   ],
 };
```

The replacement takes the whole banner's place, the `PageBanner` included: a widget that wants it dismissible renders its own, with `show` and `onDismiss`.

### Restoring the course enrollment card

Before `ENABLE_MKTG_SITE` was removed, deployments running with `ENABLE_MKTG_SITE=False` showed a "Course summary page" card in Schedule & Details instead of the promotional banner: a direct link to the course's About page, and an "Invite your students" email button.

To restore it, replace the default content with `CoursePromotionCard`. The slot passes it everything it needs. `isEditable` disables the "Invite your students" button for users with view-only access to Schedule & Details. The button's email goes to the address in Authoring's `INVITE_STUDENTS_EMAIL_TO` config key, set below too; without it, the email has no recipient (see `docs/config.md`).

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';

-import { authoringApp } from '@openedx/frontend-app-authoring';
+import { authoringApp, CoursePromotionCard, type ScheduleAndDetailsPageBannerSlotProps } from '@openedx/frontend-app-authoring';

+const CourseSummaryCard = ({
+  lmsLinkForAboutPage, courseDisplayName, platformName, isEditable,
+}: ScheduleAndDetailsPageBannerSlotProps) => (
+  <CoursePromotionCard
+    lmsLinkForAboutPage={lmsLinkForAboutPage}
+    courseDisplayName={courseDisplayName}
+    platformName={platformName}
+    isEditable={isEditable}
+  />
+);
+
 const siteConfig: SiteConfig = {
   // ...
+  commonAppConfig: {
+    INVITE_STUDENTS_EMAIL_TO: 'enrollment@example.com',
+  },
   apps: [
     shellApp,
     headerApp,
     footerApp,
     authoringApp,
+    {
+      appId: 'org.example.app.myPlugin',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.scheduleAndDetailsPageBanner.v1',
+          id: 'org.example.widget.courseSummaryCard',
+          op: WidgetOperationTypes.REPLACE,
+          relatedId: 'defaultContent',
+          component: CourseSummaryCard,
+        },
+      ],
+    },
   ],
 };
```
