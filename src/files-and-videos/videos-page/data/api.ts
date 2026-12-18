import saveAs from 'file-saver';
import { camelCaseObject, ensureConfig, getConfig } from '@edx/frontend-platform';
import { getAuthenticatedHttpClient, getHttpClient } from '@edx/frontend-platform/auth';
import { isEmpty } from 'lodash';

ensureConfig([
  'STUDIO_BASE_URL',
], 'Course Apps API service');

export const getApiBaseUrl = () => getConfig().STUDIO_BASE_URL;
export const getVideosUrl = (courseId: string) => `${getApiBaseUrl()}/api/contentstore/v1/videos/${courseId}`;
export const getCourseVideosApiUrl = (courseId: string) => `${getApiBaseUrl()}/videos/${courseId}`;

export interface VideoUsageLocation {
  displayLocation: string;
  url: string;
}

/** A video as the server returns it (camelCased). */
export interface ApiVideo {
  edxVideoId: string;
  clientVideoId: string;
  created: string;
  courseVideoImageUrl?: string | null;
  transcripts?: string[];
  status: string;
  duration?: number | null;
  downloadLink?: string;
  fileSize?: number;
  transcriptionStatus?: string;
  errorDescription?: string;
  [key: string]: unknown;
}

export interface VideoTranscriptSettings {
  transcriptDownloadHandlerUrl: string;
  transcriptUploadHandlerUrl: string;
  transcriptDeleteHandlerUrl: string;
  /** Kept as the server sends it (snake_case keys), because the keys are provider and plan names. */
  transcriptionPlans?: Record<string, any>;
  [key: string]: unknown;
}

export interface TranscriptPreferences {
  provider?: string;
  cielo24Fidelity?: string;
  cielo24Turnaround?: string;
  threePlayTurnaround?: string;
  preferredLanguages?: string[];
  videoSourceLanguage?: string;
  global?: boolean;
  modified?: Date | string;
  [key: string]: unknown;
}

/** Everything the videos endpoint returns besides the list of videos. */
export interface VideosPageSettings {
  isVideoTranscriptEnabled?: boolean;
  isAiTranslationsEnabled?: boolean;
  encodingsDownloadUrl?: string;
  videoUploadMaxFileSize?: number | string;
  videoSupportedFileFormats?: string[];
  videoImageSettings?: {
    videoImageUploadEnabled: boolean;
    supportedFileFormats?: Record<string, string>;
    [key: string]: unknown;
  };
  transcriptAvailableLanguages?: { languageCode: string; languageText: string; }[];
  transcriptCredentials?: Record<string, boolean>;
  activeTranscriptPreferences?: TranscriptPreferences | null;
  videoTranscriptSettings?: VideoTranscriptSettings;
  [key: string]: unknown;
}

export interface GetVideosResponse extends VideosPageSettings {
  previousUploads?: ApiVideo[];
}

/**
 * Fetches the videos of a course, along with the settings of the videos page.
 */
export async function getVideos(courseId: string): Promise<GetVideosResponse> {
  const { data } = await getAuthenticatedHttpClient()
    .get(getVideosUrl(courseId));
  const { video_transcript_settings: videoTranscriptSettings } = data;
  const { transcription_plans: transcriptionPlans } = videoTranscriptSettings;
  return {
    ...camelCaseObject(data),
    videoTranscriptSettings: {
      ...camelCaseObject(videoTranscriptSettings),
      transcriptionPlans,
    },
  };
}

/**
 * Fetches the list of videos of a course from the legacy videos handler.
 */
export async function fetchVideoList(courseId: string): Promise<{ videos: ApiVideo[]; }> {
  const { data } = await getAuthenticatedHttpClient()
    .get(getCourseVideosApiUrl(courseId));
  return camelCaseObject(data);
}

interface TranscriptRequest {
  videoId: string;
  language: string;
  apiUrl: string;
}

export async function deleteTranscript({ videoId, language, apiUrl }: TranscriptRequest) {
  await getAuthenticatedHttpClient()
    .delete(`${getApiBaseUrl()}${apiUrl}/${videoId}/${language}`);
}

export async function fetchTranscriptContent({
  videoId,
  language,
  apiUrl,
}: TranscriptRequest): Promise<string> {
  const { data } = await getAuthenticatedHttpClient()
    .get(`${getApiBaseUrl()}${apiUrl}?edx_video_id=${videoId}&language_code=${language}`);
  return data;
}

export async function downloadTranscript({
  videoId,
  language,
  apiUrl,
  filename,
}: TranscriptRequest & { filename: string; }) {
  const data = await fetchTranscriptContent({ videoId, language, apiUrl });
  const file = new Blob([data], { type: 'text/plain;charset=utf-8' });
  saveAs(file, filename);
}

export interface UploadTranscriptRequest extends TranscriptRequest {
  newLanguage: string;
  file: Blob;
}

export async function uploadTranscript({
  videoId,
  newLanguage,
  apiUrl,
  file,
  language,
}: UploadTranscriptRequest) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('edx_video_id', videoId);
  formData.append('language_code', language);
  formData.append('new_language_code', newLanguage);
  await getAuthenticatedHttpClient().post(`${getApiBaseUrl()}${apiUrl}`, formData);
}

/** A row of the shared files table, as passed to the download handler. */
export interface SelectedVideoRow {
  original?: {
    displayName?: string;
    downloadLink?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

/**
 * Downloads the selected videos: one directly, several as a zip file.
 * Returns the list of problems found, which is empty when everything worked.
 */
export async function getDownload(selectedRows: SelectedVideoRow[] | null, courseId: string): Promise<string[]> {
  const downloadErrors: string[] = [];
  if (selectedRows && selectedRows.length > 1) {
    const downloadLinks = selectedRows.map(row => {
      const video = row.original;
      try {
        const url = video!.downloadLink;
        const name = video!.displayName;
        return { url, name };
      } catch {
        downloadErrors.push(`Cannot find download file for ${video?.displayName || 'video'}.`);
        return null;
      }
    });
    if (!isEmpty(downloadLinks)) {
      const json = { files: downloadLinks };
      const { data } = await getAuthenticatedHttpClient()
        .put(`${getVideosUrl(courseId)}/download`, json, { responseType: 'arraybuffer' });

      const date = new Date().toString();
      const filename = `${courseId}-videos-${date}`;
      const file = new Blob([data], { type: 'application/zip' });
      saveAs(file, filename);
    }
  } else if (selectedRows?.length === 1) {
    try {
      const video = selectedRows[0].original!;
      const { downloadLink } = video;
      if (!isEmpty(downloadLink)) {
        saveAs(downloadLink!, video.displayName);
      } else {
        downloadErrors.push(`Cannot find download file for ${video?.displayName}.`);
      }
    } catch {
      downloadErrors.push('Failed to download video.');
    }
  } else {
    downloadErrors.push('No files were selected to download.');
  }

  return downloadErrors;
}

/**
 * Fetch where a video is used in a course.
 */
export async function getVideoUsagePaths(
  { courseId, videoId }: { courseId: string; videoId: string; },
): Promise<{ usageLocations: VideoUsageLocation[]; }> {
  const { data } = await getAuthenticatedHttpClient()
    .get(`${getVideosUrl(courseId)}/${videoId}/usage`);
  return camelCaseObject(data);
}

/**
 * Delete video from course.
 */
export async function deleteVideo(courseId: string, videoId: string) {
  await getAuthenticatedHttpClient()
    .delete(`${getCourseVideosApiUrl(courseId)}/${videoId}`);
}

/**
 * Add thumbnail to video.
 */
export async function addThumbnail(
  { courseId, videoId, file }: { courseId: string; videoId: string; file: Blob; },
): Promise<{ imageUrl: string; }> {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await getAuthenticatedHttpClient()
    .post(`${getApiBaseUrl()}/video_images/${courseId}/${videoId}`, formData);
  return camelCaseObject(data);
}

/**
 * Register a new video with the course, which returns the URL to upload its file to.
 */
export async function addVideo(courseId: string, file: File, signal?: AbortSignal) {
  const postJson = {
    files: [{ file_name: file.name, content_type: file.type }],
  };
  return getAuthenticatedHttpClient().post(
    getCourseVideosApiUrl(courseId),
    postJson,
    { signal },
  );
}

export async function sendVideoUploadStatus(
  courseId: string,
  edxVideoId: string,
  message: string,
  status: string,
) {
  return getAuthenticatedHttpClient()
    .post(getCourseVideosApiUrl(courseId), [{
      edxVideoId,
      message,
      status,
    }]);
}

/**
 * Upload the file of a video to the URL returned by `addVideo()`.
 */
export async function uploadVideo(
  uploadUrl: string,
  uploadFile: File,
  signal?: AbortSignal,
) {
  return getHttpClient().put(
    uploadUrl,
    uploadFile,
    {
      headers: {
        'Content-Disposition': `attachment; filename="${uploadFile.name}"`,
        'Content-Type': uploadFile.type,
      },
      multipart: false,
      signal,
    } as Parameters<ReturnType<typeof getHttpClient>['put']>[2],
  );
}

export async function deleteTranscriptPreferences(courseId: string) {
  await getAuthenticatedHttpClient().delete(`${getApiBaseUrl()}/transcript_preferences/${courseId}`);
}

export async function setTranscriptPreferences(
  courseId: string,
  preferences: TranscriptPreferences,
): Promise<TranscriptPreferences> {
  const {
    cielo24Fidelity,
    cielo24Turnaround,
    global,
    preferredLanguages,
    provider,
    threePlayTurnaround,
    videoSourceLanguage,
  } = preferences;
  const postJson = {
    cielo24_fidelity: cielo24Fidelity?.toUpperCase(),
    cielo24_turnaround: cielo24Turnaround,
    global,
    preferred_languages: preferredLanguages,
    provider,
    video_source_language: videoSourceLanguage,
    three_play_turnaround: threePlayTurnaround,
  };

  const { data } = await getAuthenticatedHttpClient()
    .post(`${getApiBaseUrl()}/transcript_preferences/${courseId}`, postJson);
  return camelCaseObject(data);
}

export interface TranscriptCredentials {
  provider: string;
  apiKey?: string;
  apiSecretKey?: string;
  username?: string;
  global?: boolean;
  [key: string]: unknown;
}

export async function setTranscriptCredentials(courseId: string, formFields: TranscriptCredentials) {
  const {
    apiKey,
    global,
    provider,
    ...otherFields
  } = formFields;
  const postJson: Record<string, unknown> = {
    api_key: apiKey,
    global,
    provider,
  };

  if (provider === '3PlayMedia') {
    const { apiSecretKey } = otherFields;
    postJson.api_secret_key = apiSecretKey;
  } else {
    const { username } = otherFields;
    postJson.username = username;
  }
  await getAuthenticatedHttpClient()
    .post(`${getApiBaseUrl()}/transcript_credentials/${courseId}`, postJson);
}
