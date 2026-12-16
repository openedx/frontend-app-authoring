import { Slot } from '@openedx/frontend-base';

export const imageAdditionalSettingsSlotId = 'org.openedx.frontend.slot.authoring.imageAdditionalSettings.v1';

/** The slot passes no props: a widget reads the image settings form with Formik's `useFormikContext()`. */
export type ImageAdditionalSettingsSlotProps = Record<string, never>;

const ImageAdditionalSettingsSlot = () => <Slot id={imageAdditionalSettingsSlotId} />;

export default ImageAdditionalSettingsSlot;
