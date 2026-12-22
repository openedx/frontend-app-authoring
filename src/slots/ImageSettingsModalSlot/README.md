# Image Settings Modal Slot

### Slot ID: `org.openedx.frontend.slot.authoring.imageSettingsModal.v1`

### Slot Props

- `isOpen: boolean` - whether the modal is open.
- `close: () => void` - closes the modal.
- `returnToSelection: () => void` - goes back to the image selection.
- `selection: { altText: string | null; externalUrl: string; url: string; classList: string[]; width?: string | number | null; height?: string | number | null }` - the image being edited.
- `imgDimensions: { width: number; height: number }` - the image's original dimensions.
- `setImgDimensions: (dimensions: { width: number; height: number }) => void` - records the image's original dimensions.
- `initialValues: ImageConfig` - the initial values of the Formik form: `altText`, `isDecorative`, `width`, `height`, `isLocked`, `classList`.
- `validationSchema: Yup.ObjectSchema` - the form's validation schema.
- `handleSubmit: (values: ImageConfig, actions) => void` - saves the values to the editor.
- `processValues?: (values: ImageConfig) => void` - called with the values before `handleSubmit`, to clean them up.

## Description

This slot holds the image settings modal of the text editor. Its default content is `ImageSettingsModalForm`: the Formik form, and the modal it renders, with the dimension and alt text controls and the [Image Additional Settings slot](../ImageAdditionalSettingsSlot/README.md).

On the legacy plugin framework, this slot merged a plugin's props into the default form, so a plugin could change `initialValues`, `validationSchema` or `processValues` without replacing the form. That is gone: to change them, replace the default content (`REPLACE` of `defaultContent`) with a component that renders `ImageSettingsModalForm` with the props it receives, changed as needed. Those props are everything the form needs.

On Save, the text editor writes the submitted values as the image tag's attributes: `width`, `height`, `altText` as `alt`, `classList` as `class`, and any other value under its own name (`isLocked` and `isDecorative` are the form's own). So a replacement can add a field: an initial value and a rule for it here, and the control in the [Image Additional Settings slot](../ImageAdditionalSettingsSlot/README.md). `ImageSettingsModalForm` takes the type of the form's values as a type parameter. When an image already in the text is edited again, `selection` carries only its URL, alt text, dimensions and classes, so an added field starts from its initial value.

Since the modal renders through a React portal, wrapping the slot's content in other markup has no visible effect.

## Examples

### Logging the values being submitted

Add the following to your site config to log the values the form submits. The diff below is against a site config that already includes `authoringApp`.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';

-import { authoringApp } from '@openedx/frontend-app-authoring';
+import {
+  authoringApp,
+  ImageSettingsModalForm,
+  type ImageSettingsModalSlotProps,
+} from '@openedx/frontend-app-authoring';

+const LoggingImageSettingsForm = (props: ImageSettingsModalSlotProps) => (
+  <ImageSettingsModalForm
+    {...props}
+    processValues={(values) => {
+      console.log('Processing values:', values);
+      props.processValues?.(values);
+    }}
+  />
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
+          slotId: 'org.openedx.frontend.slot.authoring.imageSettingsModal.v1',
+          id: 'org.example.widget.loggingImageSettingsForm',
+          op: WidgetOperationTypes.REPLACE,
+          relatedId: 'defaultContent',
+          component: LoggingImageSettingsForm,
+        },
+      ],
+    },
   ],
 };
```

### Adding a title to images

Add the following to your site config to give images a `title` attribute of at most 100 characters: the replaced form adds the value and its rule, and a widget in the Image Additional Settings slot adds the field.

```diff
-import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';
+import {
+  EnvironmentTypes, SiteConfig, WidgetOperationTypes, footerApp, headerApp, shellApp,
+} from '@openedx/frontend-base';
+import { Form } from '@openedx/paragon';
+import { useFormikContext } from 'formik';
+import * as Yup from 'yup';

-import { authoringApp } from '@openedx/frontend-app-authoring';
+import {
+  authoringApp,
+  ImageSettingsModalForm,
+  type ImageSettingsModalSlotProps,
+} from '@openedx/frontend-app-authoring';

+type TitledImageValues = ImageSettingsModalSlotProps['initialValues'] & { title: string };
+
+const TitledImageSettingsForm = (props: ImageSettingsModalSlotProps) => (
+  <ImageSettingsModalForm<TitledImageValues>
+    {...props}
+    initialValues={{ ...props.initialValues, title: '' }}
+    validationSchema={props.validationSchema.shape({ title: Yup.string().max(100) })}
+  />
+);
+
+const TitleField = () => {
+  const formik = useFormikContext<TitledImageValues>();
+  return (
+    <Form.Group isInvalid={!!formik.errors.title}>
+      <Form.Control
+        floatingLabel="Title"
+        value={formik.values.title}
+        onChange={(event) => formik.setFieldValue('title', event.target.value)}
+      />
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
+      appId: 'org.example.app.imageTitles',
+      slots: [
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.imageSettingsModal.v1',
+          id: 'org.example.widget.titledImageSettingsForm',
+          op: WidgetOperationTypes.REPLACE,
+          relatedId: 'defaultContent',
+          component: TitledImageSettingsForm,
+        },
+        {
+          slotId: 'org.openedx.frontend.slot.authoring.imageAdditionalSettings.v1',
+          id: 'org.example.widget.imageTitleField',
+          op: WidgetOperationTypes.APPEND,
+          component: TitleField,
+        },
+      ],
+    },
   ],
 };
```
