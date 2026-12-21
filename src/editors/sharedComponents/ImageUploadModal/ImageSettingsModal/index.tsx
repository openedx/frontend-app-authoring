import { useIntl } from '@openedx/frontend-base';

import './index.scss';

import { Button, Image } from '@openedx/paragon';
import { ArrowBackIos } from '@openedx/paragon/icons';
import ImageAdditionalSettingsSlot from '@src/slots/ImageAdditionalSettingsSlot';
import ImageSettingsModalSlot from '@src/slots/ImageSettingsModalSlot';
import { Formik, FormikBag, useFormikContext } from 'formik';
import React from 'react';
import * as Yup from 'yup';
import BaseModal from '../../BaseModal';
import ErrorAlert from '../../ErrorAlerts/ErrorAlert';
import AltTextControls from './AltTextControls';
import DimensionControls from './DimensionControls';
import messages from './messages';
import type {
  HTMLImageAttrs,
  ImageConfig,
  OrigImageDimensions,
} from './types';

interface ImageSettingsModalCommonProps {
  close: () => void;
  isOpen: boolean;
  returnToSelection: () => void;
  selection: {
    altText: string | null;
    externalUrl: string;
    url: string;
    classList: string[];
    width?: string | number | null;
    height?: string | number | null;
  };
}

interface ImageSettingsModalInternalProps extends ImageSettingsModalCommonProps {
  imgDimensions: OrigImageDimensions;
  setImgDimensions: (dimensions: OrigImageDimensions) => void;
}

interface ImageSettingsModalProps extends ImageSettingsModalCommonProps {
  saveToEditor: (config: HTMLImageAttrs) => void;
}

export interface ImageSettingsModalFormProps<T extends ImageConfig = ImageConfig>
  extends ImageSettingsModalCommonProps, ImageSettingsModalInternalProps
{
  initialValues: T;
  validationSchema: Yup.ObjectSchema<Record<string, any>>;
  handleSubmit: (values: T, actions: any) => void;
  processValues?: (values: T) => void;
}

const ImageSettingsModalBase = ({
  isOpen,
  close,
  returnToSelection,
  selection,
  imgDimensions,
  setImgDimensions,
}: ImageSettingsModalInternalProps) => {
  const intl = useIntl();
  const formik = useFormikContext<ImageConfig>();

  const setOriginalDimensions = React.useCallback(
    async (event: React.ChangeEvent<HTMLImageElement>) => {
      const img = event.currentTarget as HTMLImageElement;
      setImgDimensions({ width: img.naturalWidth, height: img.naturalHeight });
      if (!selection.width || !selection.height) {
        await formik.setFieldValue('width', img.naturalWidth, false);
        await formik.setFieldValue('height', img.naturalHeight, false);
      }
    },
    [formik, selection.width, selection.height],
  );

  const handleDismissError = React.useCallback(() => formik.setFieldError('altText', ''), [formik]);

  return (
    <BaseModal
      close={close}
      confirmAction={
        <Button
          variant="primary"
          onClick={formik.submitForm}
        >
          {intl.formatMessage(messages.saveButtonLabel)}
        </Button>
      }
      isOpen={isOpen}
      title={intl.formatMessage(messages.titleLabel)}
    >
      <ErrorAlert
        dismissError={handleDismissError}
        hideHeading
        isError={Boolean(formik.errors.altText)}
      >
        {intl.formatMessage(messages.altTextError)}
      </ErrorAlert>
      <Button
        iconBefore={ArrowBackIos}
        onClick={returnToSelection}
        size="inline"
        variant="link"
      >
        {intl.formatMessage(messages.replaceImageButtonLabel)}
      </Button>
      <br />
      <div className="d-flex flex-row m-2 img-settings-form-container">
        <div className="img-settings-thumbnail-container">
          <Image
            className="img-settings-thumbnail"
            onError={setOriginalDimensions}
            onLoad={setOriginalDimensions}
            src={selection.externalUrl}
          />
        </div>
        <hr className="h-100 bg-primary-200 m-0" />
        <div className="img-settings-form-controls">
          <DimensionControls originalDimensions={imgDimensions} />
          <AltTextControls />
          <ImageAdditionalSettingsSlot />
        </div>
      </div>
    </BaseModal>
  );
};

/**
 * The image settings form, and the modal it renders. This is the default content of the image settings modal slot.
 *
 * A widget that replaces it can render it with the props the slot gives, changed as needed. `T` is the type of the
 * form's values, for a replacement that adds fields of its own. The text editor writes the submitted values as the
 * image tag's attributes: `width`, `height`, `altText` as `alt`, `classList` as `class`, and any other value under its
 * own name. `isLocked` and `isDecorative` stay in the form and are not submitted.
 */
export const ImageSettingsModalForm = <T extends ImageConfig = ImageConfig>({
  isOpen,
  close,
  returnToSelection,
  selection,
  imgDimensions,
  setImgDimensions,
  initialValues,
  validationSchema,
  handleSubmit,
  processValues,
}: ImageSettingsModalFormProps<T>) => (
  <Formik
    initialValues={initialValues}
    validationSchema={validationSchema}
    onSubmit={React.useCallback(
      (values, formikHelpers) => {
        if (processValues) { processValues(values); }
        handleSubmit(values, formikHelpers);
      },
      [handleSubmit, processValues],
    )}
  >
    <ImageSettingsModalBase
      isOpen={isOpen}
      close={close}
      returnToSelection={returnToSelection}
      selection={selection}
      imgDimensions={imgDimensions}
      setImgDimensions={setImgDimensions}
    />
  </Formik>
);

/**
 * Modal display wrapping the dimension and alt-text controls for image tags
 * inserted into the TextEditor TinyMCE context.
 * Provides a thumbnail and populates dimension and alt-text controls.
 * @param {Object} props
 * @param {bool} props.isOpen - is the modal open?
 * @param {func} props.close - close the modal
 * @param {Object} props.selection - current image selection object
 * @param {func} props.saveToEditor - save the current settings to the editor
 * @param {func} props.returnToSelection - return to image selection
 */
const ImageSettingsModal = ({
  close,
  isOpen,
  returnToSelection,
  saveToEditor,
  selection,
}: ImageSettingsModalProps) => {
  const intl = useIntl();
  const [imgDimensions, setImgDimensions] = React.useState<OrigImageDimensions>({ width: 0, height: 0 });
  const initialValues: ImageConfig = {
    isLocked: true,
    width: selection.width ?? imgDimensions.width,
    height: selection.height ?? imgDimensions.height,
    isDecorative: !selection.altText,
    altText: selection.altText || '',
    classList: selection.classList,
  };
  const validationSchema = Yup.object().shape({
    isLocked: Yup.boolean(),
    isDecorative: Yup.boolean(),
    width: Yup.string().trim().matches(/^[0-9]+%?$/).required(),
    height: Yup.string().trim().matches(/^[0-9]+%?$/).required(),
    classList: Yup.array().of(Yup.string()).default([]),
    altText: Yup.string().when('isDecorative', {
      is: true,
      otherwise: (schema) => schema.required(intl.formatMessage(messages.altTextLocalFeedback)),
    }),
  });

  const handleSubmit = React.useCallback((value: ImageConfig, actions: FormikBag<ImageConfig, any>) => {
    const { width, height, isDecorative, isLocked, ...imgAttrs } = value;
    saveToEditor({
      dimensions: {
        width,
        height,
      },
      ...imgAttrs,
    });
    actions.setSubmitting(false);
  }, [saveToEditor]);

  return (
    <ImageSettingsModalSlot
      validationSchema={validationSchema}
      initialValues={initialValues}
      handleSubmit={handleSubmit}
      isOpen={isOpen}
      close={close}
      returnToSelection={returnToSelection}
      selection={selection}
      imgDimensions={imgDimensions}
      setImgDimensions={setImgDimensions}
    />
  );
};

export default ImageSettingsModal;
