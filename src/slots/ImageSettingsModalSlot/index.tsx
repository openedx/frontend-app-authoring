import { Slot } from '@openedx/frontend-base';

import {
  ImageSettingsModalForm,
  type ImageSettingsModalFormProps,
} from '@src/editors/sharedComponents/ImageUploadModal/ImageSettingsModal';

export const imageSettingsModalSlotId = 'org.openedx.frontend.slot.authoring.imageSettingsModal.v1';

export type ImageSettingsModalSlotProps = ImageSettingsModalFormProps;

const ImageSettingsModalSlot = ({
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
}: ImageSettingsModalSlotProps) => (
  <Slot
    id={imageSettingsModalSlotId}
    isOpen={isOpen}
    close={close}
    returnToSelection={returnToSelection}
    selection={selection}
    imgDimensions={imgDimensions}
    setImgDimensions={setImgDimensions}
    initialValues={initialValues}
    validationSchema={validationSchema}
    handleSubmit={handleSubmit}
    processValues={processValues}
  >
    <ImageSettingsModalForm
      validationSchema={validationSchema}
      initialValues={initialValues}
      handleSubmit={handleSubmit}
      processValues={processValues}
      isOpen={isOpen}
      close={close}
      returnToSelection={returnToSelection}
      selection={selection}
      imgDimensions={imgDimensions}
      setImgDimensions={setImgDimensions}
    />
  </Slot>
);

export default ImageSettingsModalSlot;
