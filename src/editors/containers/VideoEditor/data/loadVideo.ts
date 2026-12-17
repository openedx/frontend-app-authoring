/**
 * Builds the video editor's initial state from server data, as plain functions.
 */
import type { CourseVideo, EditorBlock, StudioView } from '@src/editors/data/apiHooks';
import {
  valueFromDuration,
} from '@src/editors/containers/VideoEditor/components/VideoSettingsModal/components/DurationWidget/hooks';
import type { LicenseDetails, VideoSharing, VideoState } from './videoState';

export const determineVideoSources = ({
  edxVideoId,
  youtubeId,
  html5Sources,
}: {
  edxVideoId?: string | null;
  youtubeId?: string | null;
  html5Sources?: string[] | null;
}): { videoId: string; videoUrl: string; fallbackVideos: string[]; } => {
  const youtubeUrl = `https://youtu.be/${youtubeId}`;
  let videoUrl: string | undefined;
  let fallbackVideos: string[] | null | undefined;
  if (youtubeId) {
    [videoUrl, fallbackVideos] = [youtubeUrl, html5Sources];
  } else if (Array.isArray(html5Sources) && html5Sources[0]) {
    [videoUrl, fallbackVideos] = [html5Sources[0], html5Sources.slice(1)];
  }
  return {
    videoId: edxVideoId || '',
    videoUrl: videoUrl || '',
    fallbackVideos: fallbackVideos || [],
  };
};

export const parseVideoSharingSetting = ({ courseSetting, blockSetting }: {
  courseSetting?: string | null;
  blockSetting?: boolean;
}): VideoSharing => {
  switch (courseSetting) {
    case 'all-on':
      return { level: 'course', value: true };
    case 'all-off':
      return { level: 'course', value: false };
    default: // 'per-video', or not set
      return { level: 'block', value: blockSetting };
  }
};

/** Picks the transcript language codes out of the studio view's HTML. */
export const parseTranscripts = ({ transcriptsData }: { transcriptsData?: string | null; }): string[] => {
  if (!transcriptsData) {
    return [];
  }
  const cleanedStr = transcriptsData.replace(/&#34;/g, '"');
  const startString = '"transcripts": ';
  const endString = ', "youtube_id_0_75": ';
  const transcriptsJson = cleanedStr.substring(
    cleanedStr.indexOf(startString) + startString.length,
    cleanedStr.indexOf(endString),
  );
  try {
    const transcriptsObj = JSON.parse(transcriptsJson);
    return Object.keys(transcriptsObj.value);
  } catch (error) {
    if (error instanceof SyntaxError) {
      // eslint-disable-next-line no-console
      console.error('Invalid JSON:', error.message);
    } else {
      throw error;
    }
    return [];
  }
};

export type ParsedLicense = [type: string | null, options: Record<string, string | boolean>, version?: string];

/**
 * Parses a license string such as "creative-commons: ver=4.0 BY NC". At the block level, the string is first picked
 * out of the studio view's HTML. Partially copied from frontend-app-learning's CourseLicense.jsx.
 */
export const parseLicense = ({ licenseData, level }: {
  licenseData?: string | null;
  level: 'block' | 'course';
}): ParsedLicense => {
  if (!licenseData) {
    return [null, {}];
  }
  let license = licenseData;
  if (level === 'block') {
    const metadataArr = licenseData.split('data-metadata');
    metadataArr.forEach(arr => {
      const parsedStr = arr.replace(/&#34;/g, '"');
      if (parsedStr.includes('license')) {
        license = parsedStr.substring(parsedStr.indexOf('"value"'), parsedStr.indexOf(', "type"')).replace(
          /"value": |"/g,
          '',
        );
      }
    });
  }
  if (!license || license.includes('null')) {
    return [null, {}];
  }
  if (license === 'all-rights-reserved') {
    // no options, so the entire thing is the license type
    return [license, {}];
  }
  // Search for a colon character denoting the end of the license type and start of the options
  const colonIndex = license.lastIndexOf(':');
  const licenseType = license.slice(0, colonIndex).trim();
  const optionStr = license.slice(colonIndex + 1).trim();
  const options: Record<string, string | boolean> = {};
  let version = '';

  optionStr.split(' ').forEach(option => {
    // Split the option into key and value. Default the value to `true` if there is no value.
    let key = '';
    let value: string | boolean = '';
    if (option.indexOf('=') !== -1) {
      [key, value] = option.split('=');
    } else {
      key = option;
      value = true;
    }
    if (key === 'ver') {
      version = value as string;
    } else {
      // Lowercase the option key to make it easier to query
      options[key.toLowerCase()] = value;
    }
  });

  return [licenseType, options, version || '4.0'];
};

/** Maps parsed license options (`by`, `nc`, `nd`, `sa`) to the editor's license details. */
export const licenseDetailsFromOptions = (options: Record<string, string | boolean>): LicenseDetails => ({
  attribution: options.by as boolean | undefined,
  noncommercial: options.nc as boolean | undefined,
  noDerivatives: options.nd as boolean | undefined,
  shareAlike: options.sa as boolean | undefined,
});

export interface CourseLicense {
  courseLicenseType: string | null;
  courseLicenseDetails: LicenseDetails;
}

/** The course's default license, from its settings details. */
export const parseCourseLicense = (courseLicense?: string | null): CourseLicense => {
  const [courseLicenseType, options] = parseLicense({ licenseData: courseLicense, level: 'course' });
  return { courseLicenseType, courseLicenseDetails: licenseDetailsFromOptions(options) };
};

export interface BuildInitialVideoStateArgs {
  /** The block's fields (`useEditorBlock().data`); undefined when creating a block. */
  block?: EditorBlock;
  /** The block's studio view (`useStudioView().data`). */
  studioView?: StudioView;
  /** The course's videos (`useVideos().data`). */
  videos?: CourseVideo[];
  blockId: string;
  /** A video picked in the video gallery (`?selectedVideoId=`): its data replaces the block's. */
  selectedVideoId?: string | null;
  /** A video URL uploaded or pasted in the video gallery (`?selectedVideoUrl=`): replaces the block's URL. */
  selectedVideoUrl?: string | null;
}

/** The video editor's initial state, built from the block, its studio view, the course details and videos. */
export const buildInitialVideoState = ({
  block,
  studioView,
  videos = [],
  blockId,
  selectedVideoId,
  selectedVideoUrl,
}: BuildInitialVideoStateArgs): VideoState => {
  let rawVideoData: Record<string, any> = block?.metadata ?? {};
  if (selectedVideoId !== undefined && selectedVideoId !== null) {
    const selectedVideo = videos.find((video) => video?.edx_video_id === selectedVideoId);
    if (selectedVideo) {
      rawVideoData = {
        edx_video_id: selectedVideo.edx_video_id,
        thumbnail: selectedVideo.course_video_image_url,
        duration: selectedVideo.duration,
        transcriptsFromSelected: selectedVideo.transcripts,
        selectedVideoTranscriptUrls: selectedVideo.transcript_urls,
      };
    }
  }

  const studioViewHtml = blockId.startsWith('lb:') ? studioView?.content : studioView?.html;

  const { videoId, videoUrl, fallbackVideos } = determineVideoSources({
    edxVideoId: rawVideoData.edx_video_id,
    youtubeId: rawVideoData.youtube_id_1_0,
    html5Sources: rawVideoData.html5_sources,
  });

  // Use the selected video url first
  const videoSourceUrl = selectedVideoUrl != null ? selectedVideoUrl : videoUrl;
  const [licenseType, licenseOptions] = parseLicense({ licenseData: studioViewHtml, level: 'block' });
  const transcripts = rawVideoData.transcriptsFromSelected
    ? rawVideoData.transcriptsFromSelected
    : parseTranscripts({ transcriptsData: studioViewHtml });

  return {
    videoSource: videoSourceUrl || '',
    videoId,
    fallbackVideos,
    allowVideoDownloads: rawVideoData.download_video,
    allowVideoSharing: parseVideoSharingSetting({
      courseSetting: block?.video_sharing_options,
      blockSetting: rawVideoData.public_access,
    }),
    transcripts,
    selectedVideoTranscriptUrls: rawVideoData.selectedVideoTranscriptUrls,
    allowTranscriptDownloads: rawVideoData.download_track,
    showTranscriptByDefault: rawVideoData.show_captions,
    duration: { // TODO duration is not always sent so they should be calculated.
      startTime: valueFromDuration(rawVideoData.start_time || '00:00:00'),
      stopTime: valueFromDuration(rawVideoData.end_time || '00:00:00'),
      total: rawVideoData.duration || 0, // TODO can we get total duration? if not, probably dropping from widget
    },
    handout: rawVideoData.handout,
    handoutUrl: rawVideoData.handout ? block?.handout_url : null,
    licenseType,
    licenseDetails: licenseDetailsFromOptions(licenseOptions),
    thumbnail: rawVideoData.thumbnail,
    allowTranscriptImport: false,
  };
};
