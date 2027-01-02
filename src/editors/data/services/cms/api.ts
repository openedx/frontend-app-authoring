import type { AxiosRequestConfig } from 'axios';
import { snakeCaseKeys, camelizeKeys } from '@src/editors/utils';
import { isLibraryKey } from '../../../../generic/key-utils';
import * as urls from './urls';
import {
  get,
  post,
  put,
  deleteObject,
} from './utils';
import { durationStringFromValue } from '../../../containers/VideoEditor/components/VideoSettingsModal/components/DurationWidget/hooks';

const fetchByUnitIdOptions: AxiosRequestConfig = {};

export interface Pagination {
  start: number;
  end: number;
  page: number;
  pageSize: number;
  totalCount: number;
}

export interface AssetResponse {
  assets: Record<string, string>[]; // In the raw response here, these are NOT camel-cased yet.
}

export type FieldsResponse = {
  display_name: string; // In the raw response here, these are NOT camel-cased yet.
  data: any;
  metadata: Record<string, any>;
} & Record<string, any>; // In courses (but not in libraries), there are many other fields returned here.

export interface AncestorsResponse {
  ancestors: {
    id: string;
    display_name: string; // In the raw response here, these are NOT camel-cased yet.
    category: string;
    has_children: boolean;
  }[];
}

export const loadImage = (imageData) => ({
  ...imageData,
  dateAdded: new Date(imageData.dateAdded.replace(' at', '')).getTime(),
});

export const loadImages = (rawImages) =>
  camelizeKeys(rawImages).reduce(
    (obj, image) => ({ ...obj, [image.id]: loadImage(image) }),
    {},
  );

export const parseYoutubeId = (src: string): string | null => {
  const youtubeRegex =
    /^((?:https?:)?\/\/)?((?:www|m)\.)?((?:youtube\.com|youtu.be))(\/(?:[\w-]+\?v=|embed\/|v\/)?)([\w-]+)(\S+)?$/;
  const match = src.match(youtubeRegex);
  if (!match) {
    return null;
  }
  return match[5];
};

export const processVideoIds = ({
  videoId,
  videoUrl,
  fallbackVideos,
}: { videoId: string; videoUrl: string; fallbackVideos: string[]; }) => {
  let youtubeId: string | null = '';
  const html5Sources: string[] = [];

  if (videoUrl) {
    if (parseYoutubeId(videoUrl)) {
      youtubeId = parseYoutubeId(videoUrl);
    } else {
      html5Sources.push(videoUrl);
    }
  }

  if (fallbackVideos) {
    fallbackVideos.forEach((src) => (src ? html5Sources.push(src) : null));
  }

  return {
    edxVideoId: videoId,
    html5Sources,
    youtubeId,
  };
};

export const isEdxVideo = (src: string): boolean => {
  const uuid4Regex = /^[0-9a-fA-F]{8}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{12}$/;
  if (src && src.match(uuid4Regex)) {
    return true;
  }
  return false;
};

export const processLicense = (licenseType, licenseDetails) => {
  if (licenseType === 'creative-commons') {
    return 'creative-commons: ver=4.0'.concat(
      licenseDetails.attribution ? ' BY' : '',
      licenseDetails.noncommercial ? ' NC' : '',
      licenseDetails.noDerivatives ? ' ND' : '',
      licenseDetails.shareAlike ? ' SA' : '',
    );
  }
  if (licenseType === 'all-rights-reserved') {
    return 'all-rights-reserved';
  }
  return '';
};

export const apiMethods = {
  fetchBlockById: ({ blockId }): Promise<{ data: FieldsResponse; }> =>
    get(
      urls.block({ blockId }),
    ),
  /** A better name for this would be 'get ancestors of block' */
  fetchByUnitId: ({ blockId }): Promise<{ data: AncestorsResponse; }> =>
    get(
      urls.blockAncestor({ blockId }),
      fetchByUnitIdOptions,
    ),
  fetchStudioView: ({ blockId }) =>
    get(
      urls.blockStudioView({ blockId }),
    ),
  fetchCourseImages: ({
    learningContextId,
    pageNumber,
  }): Promise<{ data: AssetResponse & Pagination; }> => {
    const params = {
      asset_type: 'Images',
      page: pageNumber,
    };
    return get(
      `${urls.courseAssets({ learningContextId })}`,
      { params },
    );
  },
  fetchLibraryImages: ({ blockId }) =>
    get(
      `${urls.libraryAssets({ blockId })}`,
    ),
  fetchVideos: ({ learningContextId }) =>
    get(
      urls.courseVideos({ learningContextId }),
    ),
  fetchCourseDetails: ({ learningContextId }) =>
    get(
      urls.courseDetailsUrl({ learningContextId }),
    ),
  fetchAdvancedSettings: ({ learningContextId }) =>
    get(
      urls.courseAdvanceSettings({ learningContextId }),
    ),
  uploadAsset: ({
    blockId,
    learningContextId,
    asset,
  }) => {
    const data = new FormData();
    data.append('file', asset);
    if (isLibraryKey(learningContextId)) {
      data.set('content', asset);
      return put(
        `${urls.libraryAssets({ blockId, assetName: asset.name })}`,
        data,
      );
    }
    return post(
      urls.courseAssets({ learningContextId }),
      data,
    );
  },
  uploadThumbnail: ({
    learningContextId,
    videoId,
    thumbnail,
  }) => {
    const data = new FormData();
    data.append('file', thumbnail);
    return post(
      urls.thumbnailUpload({ learningContextId, videoId }),
      data,
    );
  },
  checkTranscriptsForImport: ({
    blockId,
    youTubeId,
    videoId,
  }) => {
    const getJSON =
      `{"locator":"${blockId}","videos":[{"mode":"youtube","video":"${youTubeId}","type":"youtube"},{"mode":"edx_video_id","type":"edx_video_id","video":"${videoId}"}]}`;
    return get(
      urls.checkTranscriptsForImport({
        parameters: encodeURIComponent(getJSON),
      }),
    );
  },
  importTranscript: ({
    blockId,
    youTubeId,
  }) => {
    const getJSON = `{"locator":"${blockId}","videos":[{"mode":"youtube","video":"${youTubeId}","type":"youtube"}]}`;
    return get(
      urls.replaceTranscript({
        parameters: encodeURIComponent(getJSON),
      }),
    );
  },
  getTranscript: ({
    language,
    blockId,
    videoId,
  }) => {
    const getJSON = { data: { lang: language, edx_video_id: videoId } };
    return get(
      `${urls.videoTranscripts({ blockId })}?language_code=${language}`,
      getJSON,
    );
  },
  getTranscriptV2: ({
    handlerUrl,
    language,
    videoId,
  }) => {
    const getJSON = { data: { lang: language, edx_video_id: videoId } };
    return get(
      `${urls.transcriptXblockV2({ transcriptHandlerUrl: handlerUrl })}?language_code=${language}`,
      getJSON,
    );
  },
  deleteTranscript: ({
    language,
    blockId,
    videoId,
  }) => {
    const deleteJSON = { data: { lang: language, edx_video_id: videoId } };
    return deleteObject(
      urls.videoTranscripts({ blockId }),
      deleteJSON,
    );
  },
  deleteTranscriptV2: ({
    handlerUrl,
    language,
    videoId,
  }) => {
    const deleteJSON = { data: { lang: language, edx_video_id: videoId } };
    return deleteObject(
      urls.transcriptXblockV2({ transcriptHandlerUrl: handlerUrl }),
      deleteJSON,
    );
  },
  uploadTranscript: ({
    blockId,
    transcript,
    videoId,
    language,
    newLanguage = null as string | null,
  }) => {
    const data = new FormData();
    data.append('file', transcript);
    data.append('edx_video_id', videoId);
    data.append('language_code', language);
    data.append('new_language_code', newLanguage || language);
    return post(
      urls.videoTranscripts({ blockId }),
      data,
    );
  },
  uploadTranscriptV2: ({
    handlerUrl,
    transcript,
    videoId,
    language,
    newLanguage = null as string | null,
  }) => {
    const data = new FormData();
    data.append('file', transcript);
    data.append('edx_video_id', videoId);
    data.append('language_code', language);
    data.append('new_language_code', newLanguage || language);
    return post(
      urls.transcriptXblockV2({ transcriptHandlerUrl: handlerUrl }),
      data,
    );
  },
  normalizeContent: ({
    blockId,
    blockType,
    content,
    learningContextId,
    title,
  }: {
    blockId: string;
    blockType: string;
    content: any; // string for 'html' blocks, otherwise Record<string, any>
    learningContextId: string;
    title: string;
  }) => {
    let response = {};
    if (blockType === 'html') {
      response = {
        category: blockType,
        courseKey: learningContextId,
        data: content,
        has_changes: true,
        id: blockId,
        metadata: { display_name: title },
      };
    } else if (blockType === 'problem') {
      response = {
        data: content.olx,
        category: blockType,
        courseKey: learningContextId,
        has_changes: true,
        id: blockId,
        metadata: { display_name: title, ...content.settings },
      };
    } else if (blockType === 'video') {
      const {
        html5Sources,
        edxVideoId,
        youtubeId,
      } = processVideoIds({
        videoId: content.videoId,
        videoUrl: content.videoSource,
        fallbackVideos: content.fallbackVideos,
      });
      response = {
        category: blockType,
        courseKey: learningContextId,
        display_name: title,
        id: blockId,
        metadata: {
          display_name: title,
          download_video: content.allowVideoDownloads,
          public_access: content.allowVideoSharing.value,
          edx_video_id: edxVideoId,
          html5_sources: html5Sources,
          youtube_id_1_0: youtubeId,
          thumbnail: content.thumbnail,
          download_track: content.allowTranscriptDownloads,
          track: '', // TODO Downloadable Transcript URL. Backend expects a file name, for example: "something.srt"
          show_captions: content.showTranscriptByDefault,
          handout: content.handout,
          start_time: durationStringFromValue(content.duration.startTime),
          end_time: durationStringFromValue(content.duration.stopTime),
          license: processLicense(content.licenseType, content.licenseDetails),
        },
      };
    } else if (blockType === 'pdf') {
      response = {
        category: blockType,
        courseKey: learningContextId,
        has_changes: true,
        id: blockId,
        metadata: { ...snakeCaseKeys(content), display_name: title },
      };
    } else if (blockType === 'openedx_flashcards') {
      response = {
        category: blockType,
        courseKey: learningContextId,
        has_changes: true,
        id: blockId,
        metadata: { ...snakeCaseKeys(content), display_name: title },
      };
    } else if (blockType === 'openedx_matching') {
      response = {
        category: blockType,
        courseKey: learningContextId,
        has_changes: true,
        id: blockId,
        metadata: { ...snakeCaseKeys(content), display_name: title },
      };
    } else {
      throw new TypeError(`No Block in V2 Editors named /"${blockType}/", Cannot Save Content.`);
    }
    return { ...response };
  },
  saveBlock: ({
    blockId,
    blockType,
    content,
    learningContextId,
    title,
  }) =>
    post(
      urls.block({ blockId }),
      apiMethods.normalizeContent({
        blockType,
        content,
        blockId,
        learningContextId,
        title,
      }),
    ),
  fetchVideoFeatures: () =>
    get(
      urls.videoFeatures(),
    ),
  uploadVideo: ({
    data,
    learningContextId,
  }) =>
    post(
      urls.courseVideos({ learningContextId }),
      data,
    ),
  validateBlockNumericInput: ({
    data,
  }) =>
    post(
      urls.validateNumericInputUrl(),
      data,
    ),
};

export default apiMethods;
