import { getSiteConfig } from '@openedx/frontend-base';

/** Read on every call, not at module load, so a config change made at runtime (or in a test) applies. */
const studioBaseUrl = (): string => getSiteConfig().cmsBaseUrl ?? '';

/** The download link of a transcript of a video picked from the course's videos. */
export const mediaTranscriptURL = ({ transcriptUrl }: { transcriptUrl: string; }): string => (
  `${studioBaseUrl()}${transcriptUrl}`
);

/** The download link of the video's handout. */
export const downloadVideoHandoutUrl = ({ handout }: { handout: string; }): string => (
  `${studioBaseUrl()}${handout}`
);
