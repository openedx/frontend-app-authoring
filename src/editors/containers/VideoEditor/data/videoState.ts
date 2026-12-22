/**
 * The video editor's form state: what the user is editing and what gets saved.
 *
 * Values that are server data and never edited here are not part of it: read them from their React Query hooks
 * instead.
 *
 *   allowThumbnailUpload, videoSharingEnabledForAll -> useVideoFeatures().data
 *   videoSharingEnabledForCourse, videoSharingLearnMoreLink -> useEditorBlock().data (video_sharing_enabled/_doc_url)
 *   courseLicenseType, courseLicenseDetails -> useCourseLicense() (parsed from useCourseDetails().data)
 *   transcriptHandlerUrl -> useHandlerUrl('studio_transcript').data
 */
import { videoTranscriptLanguages } from '@src/editors/data/constants/video';
import {
  downloadVideoHandoutUrl,
  downloadVideoTranscriptURL,
  downloadVideoTranscriptURLV2,
  mediaTranscriptURL,
} from '@src/editors/data/services/cms/urls';

export interface LicenseDetails {
  attribution?: boolean;
  noncommercial?: boolean;
  noDerivatives?: boolean;
  shareAlike?: boolean;
}

export interface VideoSharing {
  /** 'course' when the course setting decides, so the block setting cannot be changed. */
  level: 'block' | 'course';
  value?: boolean;
}

export interface VideoDuration {
  /** Milliseconds */
  startTime: number;
  /** Milliseconds; 0 means "play to the end". */
  stopTime: number;
  total: number;
}

export interface VideoState {
  videoSource: string;
  videoId: string;
  fallbackVideos: string[];
  allowVideoDownloads?: boolean;
  allowVideoSharing: VideoSharing;
  thumbnail?: string | null;
  /** Language codes. An empty string is a transcript row whose language has not been picked yet. */
  transcripts: string[];
  /** Transcript download URLs (relative to Studio) of a video picked from the course's videos, by language. */
  selectedVideoTranscriptUrls?: Record<string, string>;
  allowTranscriptDownloads?: boolean;
  duration: VideoDuration;
  showTranscriptByDefault?: boolean;
  handout?: string | null;
  /** Where to download the handout from, as Studio resolved it. Not saved. */
  handoutUrl?: string | null;
  licenseType: string | null;
  licenseDetails: LicenseDetails;
  /** Set once a YouTube transcript check says one can be imported. It is never unset. */
  allowTranscriptImport?: boolean;
}

/** What the state looks like before anything is loaded. */
export const initialVideoState: VideoState = {
  videoSource: '',
  videoId: '',
  fallbackVideos: ['', ''],
  allowVideoDownloads: false,
  allowVideoSharing: { level: 'block', value: false },
  thumbnail: null,
  transcripts: [],
  selectedVideoTranscriptUrls: {},
  allowTranscriptDownloads: false,
  duration: { startTime: 0, stopTime: 0, total: 0 },
  showTranscriptByDefault: false,
  handout: null,
  handoutUrl: null,
  licenseType: null,
  licenseDetails: {
    attribution: true,
    noncommercial: false,
    noDerivatives: false,
    shareAlike: false,
  },
  allowTranscriptImport: false,
};

export type VideoAction = { type: 'updateField'; payload: Partial<VideoState>; };

/** `updateField` merges the given fields into the state. */
export const videoReducer = (state: VideoState, action: VideoAction): VideoState => {
  switch (action.type) {
    case 'updateField':
      return { ...state, ...action.payload };
    default:
      return state;
  }
};

/**
 * The content to save: what `getContent()` returns for a video block. Same fields as the old `videoSettings`
 * selector; `normalizeContent()` in `services/cms/api.ts` turns it into the request body.
 */
export const videoSettings = (state: VideoState) => ({
  videoSource: state.videoSource,
  videoId: state.videoId,
  fallbackVideos: state.fallbackVideos,
  allowVideoDownloads: state.allowVideoDownloads,
  allowVideoSharing: state.allowVideoSharing,
  thumbnail: state.thumbnail,
  transcripts: state.transcripts,
  selectedVideoTranscriptUrls: state.selectedVideoTranscriptUrls,
  allowTranscriptDownloads: state.allowTranscriptDownloads,
  duration: state.duration,
  showTranscriptByDefault: state.showTranscriptByDefault,
  handout: state.handout,
  licenseType: state.licenseType,
  licenseDetails: state.licenseDetails,
});

export type VideoSettings = ReturnType<typeof videoSettings>;

/** The transcript languages not used by any transcript yet. */
export const openLanguages = (transcripts: string[] | null | undefined): string[] => (
  Object.keys(videoTranscriptLanguages).filter((lang) => !transcripts?.includes(lang))
);

/** Where to download a transcript from. Library blocks go through the block's transcript handler. */
export const getTranscriptDownloadUrl = ({
  isLibrary,
  blockId,
  transcriptHandlerUrl = '',
  language,
}: {
  isLibrary: boolean;
  blockId: string;
  transcriptHandlerUrl?: string;
  language: string;
}): string => {
  if (isLibrary) {
    return downloadVideoTranscriptURLV2({ transcriptHandlerUrl, language });
  }
  return downloadVideoTranscriptURL({ blockId, language });
};

/** The download link of a transcript of a video picked from the course's videos. */
export const buildTranscriptUrl = ({ transcriptUrl }: {
  transcriptUrl: string;
}): string => mediaTranscriptURL({ transcriptUrl });

export const getHandoutDownloadUrl = ({ handout, handoutUrl }: {
  handout?: string | null;
  handoutUrl?: string | null;
}): string => {
  const url = (handoutUrl ?? handout) as string;
  // A full or CDN (//host/...) URL is already complete: only Studio paths need the Studio host.
  return /^(https?:)?\/\//.test(url) ? url : downloadVideoHandoutUrl({ handout: url });
};
