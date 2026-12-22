# Video Transcript Additional Translations Slot

### Slot ID: `org.openedx.frontend.slot.authoring.videoTranscriptAdditionalTranslations.v1`

### Slot Props

- `setIsAiTranslations: (value: boolean) => void` - a React state setter: tells the drawer whether AI translations are selected.
- `closeTranscriptSettings: () => void` - closes the transcript settings drawer.
- `courseId: string` - the ID of the current course.
- `additionalProps: { transcriptType: string | null; isAiTranslationsEnabled: boolean }` - the transcript provider currently selected (`null` until one is), and whether AI translations are enabled for the course.

`transcriptType` and `isAiTranslationsEnabled` come grouped under `additionalProps`, as they did with the legacy plugin slot, so a widget written for it reads them the same way.

## Description

This slot renders at the bottom of the Transcript settings drawer of the Videos page, below the transcript provider options. It has no default content: it renders nothing until a site adds a widget. While `setIsAiTranslations(true)` is in effect, the drawer hides its own title and provider options, leaving the widget the whole drawer.

## Examples

### Added custom transcript option

![A custom transcript option in the Transcript settings drawer](./images/additional-translation-example.png)

Add the following to your site config to show a custom transcript option in the drawer. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';
+import { Collapsible, Icon } from '@openedx/paragon';
+import { ChevronRight } from '@openedx/paragon/icons';

-import { authoringApp } from '@openedx/frontend-app-authoring';
+import { authoringApp, type VideoTranscriptAdditionalTranslationsSlotProps } from '@openedx/frontend-app-authoring';

+const TranslationsBlock = ({ setIsAiTranslations, courseId }: VideoTranscriptAdditionalTranslationsSlotProps) => (
+  <div className="mt-3">
+    <Collapsible.Advanced onOpen={() => setIsAiTranslations(courseId === 'anyId')}>
+      <Collapsible.Trigger className="row m-0 justify-content-between align-items-center">
+        Custom transcript
+        <Icon src={ChevronRight} />
+      </Collapsible.Trigger>
+    </Collapsible.Advanced>
+  </div>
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
+          slotId: 'org.openedx.frontend.slot.authoring.videoTranscriptAdditionalTranslations.v1',
+          id: 'org.example.widget.translationsBlock',
+          op: WidgetOperationTypes.APPEND,
+          component: TranslationsBlock,
+        },
+      ],
+    },
   ],
 };
```
