import { Slot } from '@openedx/frontend-base';
import type { Dispatch, SetStateAction } from 'react';

export const additionalTranslationsComponentSlotId =
  'org.openedx.frontend.slot.authoring.videoTranscriptAdditionalTranslations.v1';

export interface AdditionalTranslationsComponentSlotProps {
  setIsAiTranslations: Dispatch<SetStateAction<boolean>>;
  closeTranscriptSettings: () => void;
  courseId: string;
  additionalProps: {
    /** The transcript provider picked in the drawer, `null` until one is. */
    transcriptType: string | null;
    isAiTranslationsEnabled: boolean;
  };
}

// The component takes `transcriptType` and `isAiTranslationsEnabled` flat, and hands them to widgets grouped under
// `additionalProps`, as the legacy slot did.
type ComponentProps =
  & Omit<AdditionalTranslationsComponentSlotProps, 'additionalProps'>
  & AdditionalTranslationsComponentSlotProps['additionalProps'];

const AdditionalTranslationsComponentSlot = ({
  setIsAiTranslations,
  closeTranscriptSettings,
  courseId,
  transcriptType,
  isAiTranslationsEnabled,
}: ComponentProps) => (
  <Slot
    id={additionalTranslationsComponentSlotId}
    setIsAiTranslations={setIsAiTranslations}
    closeTranscriptSettings={closeTranscriptSettings}
    courseId={courseId}
    additionalProps={{ transcriptType, isAiTranslationsEnabled }}
  />
);

export default AdditionalTranslationsComponentSlot;
