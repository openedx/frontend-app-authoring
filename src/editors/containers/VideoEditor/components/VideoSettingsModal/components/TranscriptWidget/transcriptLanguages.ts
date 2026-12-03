import type { IntlShape } from '@edx/frontend-platform/i18n';
import { in8lTranscriptLanguages } from '@src/editors/data/constants/video';

/** The names of the transcripts' languages, comma-separated, or 'None'. Unset ('') languages are skipped. */
export const transcriptLanguages = (transcripts: string[] | null | undefined, intl: IntlShape): string => {
  if (transcripts && transcripts.length > 0) {
    const fullTextTranslatedStrings = in8lTranscriptLanguages(intl);
    return transcripts
      .filter((transcript) => transcript !== '')
      .map((transcript) => fullTextTranslatedStrings[transcript])
      .join(', ');
  }
  return 'None';
};

export const hasTranscripts = (transcripts: string[] | null | undefined): boolean => (
  !!transcripts && transcripts.length > 0
);
