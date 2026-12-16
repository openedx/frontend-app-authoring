# Image Additional Settings Slot

### Slot ID: `org.openedx.frontend.slot.authoring.imageAdditionalSettings.v1`

### Slot Props

None. The slot renders inside the image settings form, so a widget reads and changes the form's values with Formik's `useFormikContext()`: `altText`, `isDecorative`, `width`, `height`, `isLocked` and `classList`.

## Description

This slot renders in the image settings modal of the text editor, below the dimension and alt text controls, and is meant for more settings. It has no default content: it renders nothing until a site adds a widget.

Combined with the [Image Settings Modal slot](../ImageSettingsModalSlot/README.md), it lets a site add settings to the form, with their initial values and validation.

## Examples

### Added "Showcase" checkbox

![The image settings modal with a "Showcase Image" checkbox](./images/image-additional-settings-slot-example.png)

Add the following to your site config to add a checkbox that adds or removes the `showcase` class on the image. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';
+import { Form } from '@openedx/paragon';
+import { useFormikContext } from 'formik';

-import { authoringApp } from '@openedx/frontend-app-authoring';
+import { authoringApp, imageAdditionalSettingsSlotId } from '@openedx/frontend-app-authoring';

+const ShowcaseClassEditor = () => {
+  const formik = useFormikContext<{ classList: string[] }>();
+  const { classList } = formik.values;
+
+  const handleChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
+    const filteredList = classList.filter((c) => c !== 'showcase');
+    const newList = event.target.checked ? [...filteredList, 'showcase'] : filteredList;
+    await formik.setFieldValue('classList', newList);
+  };
+
+  return (
+    <Form.Group>
+      <Form.Label>
+        <Form.Checkbox checked={classList.includes('showcase')} onChange={handleChange} />
+        Showcase Image
+      </Form.Label>
+    </Form.Group>
+  );
+};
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
+          slotId: imageAdditionalSettingsSlotId,
+          id: 'org.example.widget.showcaseClassEditor',
+          op: WidgetOperationTypes.APPEND,
+          component: ShowcaseClassEditor,
+        },
+      ],
+    },
   ],
 };
```
