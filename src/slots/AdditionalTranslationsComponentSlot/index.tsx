import { Slot } from '@openedx/frontend-base';
import type { Dispatch, SetStateAction } from 'react';

export const additionalTranslationsComponentSlotId =
  'org.openedx.frontend.slot.authoring.videoTranscriptAdditionalTranslations.v1';

export interface AdditionalTranslationsComponentSlotProps {
  setIsAiTranslations: Dispatch<SetStateAction<boolean>>;
  closeTranscriptSettings: () => void;
  courseId: string;
  additionalProps: {
    transcriptType: string;
    isAiTranslationsEnabled: boolean;
  };
}

// The component takes `transcriptType` and `isAiTranslationsEnabled` flat, and hands them to widgets grouped under
// `additionalProps`, as the legacy slot did.
interface ComponentProps extends Omit<AdditionalTranslationsComponentSlotProps, 'additionalProps'> {
  transcriptType: string;
  isAiTranslationsEnabled: boolean;
}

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
