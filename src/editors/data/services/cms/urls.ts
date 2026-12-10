import { getConfig } from '@edx/frontend-platform';
import { isLibraryKey, isLibraryV1Key } from '../../../../generic/key-utils';
import { getXBlockAssetsApiUrl } from '../../../../library-authoring/data/api';

/**
 * A little helper so we can write the types of these functions more compactly
 * The main purpose of this is to indicate the params are all strings.
 */
type UrlFunction = (args: Record<string, string>) => string;

/** Read on every call, not at module load, so a config change made at runtime (or in a test) applies. */
const studioBaseUrl = (): string => getConfig().STUDIO_BASE_URL;

export const libraryV1 = ({ learningContextId }) => (
  `${studioBaseUrl()}/library/${learningContextId}`
);

export const unit = ({ unitUrl, blockId }) => (
  `${studioBaseUrl()}/container/${unitUrl.data.ancestors[0]?.id}#${blockId}`
);

export const returnUrl = ({
  unitUrl,
  learningContextId,
  blockId,
}): string => {
  // Is this a v1 library?
  if (isLibraryV1Key(learningContextId)) {
    // when the learning context is a v1 library, return to the library page
    return libraryV1({ learningContextId });
  }
  // Is this a v2 library?
  if (isLibraryKey(learningContextId)) {
    // when it's a v2 library, there will be no return url (instead a closed popup)
    // (temporary) don't throw error, just return empty url. it will fail it's network connection but otherwise
    // the app will run
    // throw new Error('Return url not available (or needed) for V2 libraries');
    return '';
  }
  // when the learning context is a course, return to the unit page
  // only do this for v1 blocks
  if (unitUrl && blockId.includes('block-v1')) {
    return unit({ unitUrl, blockId });
  }
  return '';
};

export const block = (({ blockId }) => (
  blockId.startsWith('lb:')
    ? `${studioBaseUrl()}/api/xblock/v2/xblocks/${blockId}/fields/`
    : `${studioBaseUrl()}/xblock/${blockId}`
)) satisfies UrlFunction;

export const blockAncestor = (({ blockId }) => {
  if (blockId.includes('block-v1')) {
    return `${block({ blockId })}?fields=ancestorInfo`;
  }
  throw new Error('Block ancestor not available (and not needed) for V2 blocks');
}) satisfies UrlFunction;

export const blockStudioView = (({ blockId }) => (
  blockId.includes('block-v1')
    ? `${block({ blockId })}/studio_view`
    : `${studioBaseUrl()}/api/xblock/v2/xblocks/${blockId}/view/studio_view/`
)) satisfies UrlFunction;

export const courseAssets = (({ learningContextId }) => (
  `${studioBaseUrl()}/assets/${learningContextId}/`
)) satisfies UrlFunction;

export const libraryAssets = (({ blockId, assetName }) => (
  assetName
    ? `${getXBlockAssetsApiUrl(blockId)}static/${encodeURI(assetName)}`
    : `${getXBlockAssetsApiUrl(blockId)}`
)) satisfies UrlFunction;

export const thumbnailUpload = (({ learningContextId, videoId }) => (
  `${studioBaseUrl()}/video_images/${learningContextId}/${videoId}`
)) satisfies UrlFunction;

export const videoTranscripts = (({ blockId }) => (
  `${block({ blockId })}/handler/studio_transcript/translation`
)) satisfies UrlFunction;

export const downloadVideoTranscriptURL = (({ blockId, language }) => (
  `${videoTranscripts({ blockId })}?language_code=${language}`
)) satisfies UrlFunction;

export const transcriptXblockV2 = (({ transcriptHandlerUrl }) => (
  `${transcriptHandlerUrl}translation`
)) satisfies UrlFunction;

export const downloadVideoTranscriptURLV2 = (({ transcriptHandlerUrl, language }) => (
  `${transcriptXblockV2({ transcriptHandlerUrl })}?language_code=${language}`
)) satisfies UrlFunction;

export const mediaTranscriptURL = (({ transcriptUrl }) => (
  `${studioBaseUrl()}${transcriptUrl}`
)) satisfies UrlFunction;

export const downloadVideoHandoutUrl = (({ handout, learningContextId }) => {
  // Studio cannot serve course-agnostic /static/ paths, so resolve them to this course's asset URL.
  if (handout?.startsWith('/static/') && learningContextId?.startsWith('course-v1:')) {
    // Match the stored asset name: Studio turns '/' and other characters outside [\w.%-] into '_'
    // (opaque_keys AssetLocator.clean_keeping_underscores). A query string is not part of the name.
    const displayName = handout.slice('/static/'.length).split(/[?#]/)[0].replace(/[^\p{L}\p{N}_.%-]/gu, '_');
    const assetKeyPrefix = learningContextId.replace('course-v1:', 'asset-v1:');
    return `${studioBaseUrl()}/${assetKeyPrefix}+type@asset+block@${displayName}`;
  }
  return `${studioBaseUrl()}${handout}`;
}) satisfies UrlFunction;

export const courseDetailsUrl = (({ learningContextId }) => (
  `${studioBaseUrl()}/settings/details/${learningContextId}`
)) satisfies UrlFunction;

export const checkTranscriptsForImport = (({ parameters }) => (
  `${studioBaseUrl()}/transcripts/check?data=${parameters}`
)) satisfies UrlFunction;

export const replaceTranscript = (({ parameters }) => (
  `${studioBaseUrl()}/transcripts/replace?data=${parameters}`
)) satisfies UrlFunction;

export const courseAdvanceSettings = (({ learningContextId }) => (
  `${studioBaseUrl()}/api/contentstore/v0/advanced_settings/${learningContextId}`
)) satisfies UrlFunction;

export const videoFeatures = (): string => `${studioBaseUrl()}/video_features/`;

export const courseVideos = (({ learningContextId }) => (
  `${studioBaseUrl()}/videos/${learningContextId}`
)) satisfies UrlFunction;

export const boundHandlerUrl = (({ blockId, handlerName }) => (
  `${studioBaseUrl()}/api/xblock/v2/xblocks/${blockId}/handler_url/${handlerName}/`
)) satisfies UrlFunction;

export const validateNumericInputUrl = (): string => `${studioBaseUrl()}/api/contentstore/v2/validate/numerical-input/`;

export const handlerUrl = (({ blockId, handlerName }) => (
  `${studioBaseUrl()}/xblock/${blockId}/handler/${handlerName}`
)) satisfies UrlFunction;
