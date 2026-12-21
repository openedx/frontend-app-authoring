import { getSiteConfig } from '@openedx/frontend-base';
import { isLibraryKey, isLibraryV1Key } from '../../../../generic/key-utils';
import { getXBlockAssetsApiUrl } from '../../../../library-authoring/data/api';

/**
 * A little helper so we can write the types of these functions more compactly
 * The main purpose of this is to indicate the params are all strings.
 */
type UrlFunction = (args: Record<string, string>) => string;

/** Read on every call, not at module load, so a config change made at runtime (or in a test) applies. */
const studioBaseUrl = (): string => getSiteConfig().cmsBaseUrl ?? '';

export const libraryV1 = ({ learningContextId }) => (
  `${studioBaseUrl()}/library/${learningContextId}`
);

/**
 * The block's unit page, a page of this app: a router path relative to Authoring's root, for `useNavigateTo()` (in
 * `editors/hooks.ts`), with the block in the hash.
 */
export const unit = ({ unitUrl, learningContextId, blockId }) => (
  `/course/${learningContextId}/container/${unitUrl.data.ancestors[0]?.id}#${blockId}`
);

/**
 * Where an editor goes back to when whoever opened it gave no way back: the block's unit page (a router path, see
 * `unit`), a v1 library's page in legacy Studio (a full URL), or `''` where there is none.
 */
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
    return unit({ unitUrl, learningContextId, blockId });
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
