import React from 'react';
import { act, initializeMocks, renderHook, waitFor } from '@src/testUtils';
import * as urls from '@src/editors/data/services/cms/urls';
import type { VideoState } from './data/videoState';
import { useVideoEditor } from './VideoEditorContext';
import {
  courseBlockId,
  courseId,
  libraryBlockId,
  libraryId,
  makeVideoEditorWrapper,
  studioEndpointUrl,
  type VideoTestOptions,
} from './videoEditorTestRender';

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];

const renderVideoEditorHook = (options: VideoTestOptions = {}) =>
  renderHook(() => useVideoEditor(), { wrapper: makeVideoEditorWrapper(options) });

const transcriptUrl = urls.videoTranscripts({ studioEndpointUrl, blockId: courseBlockId });
const file = (name: string) => new File(['content'], name);

describe('VideoEditorProvider', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  describe('state', () => {
    it('updates the state, and getState() and stateRef see the update at once', () => {
      const stateRef = React.createRef<VideoState | null>() as React.MutableRefObject<VideoState | null>;
      const { result } = renderVideoEditorHook({ videoState: { videoId: 'a' }, stateRef });
      expect(stateRef.current?.videoId).toEqual('a');
      act(() => {
        result.current.updateField({ videoId: 'b' });
        expect(result.current.getState().videoId).toEqual('b');
        expect(stateRef.current?.videoId).toEqual('b');
      });
      expect(result.current.state.videoId).toEqual('b');
    });
  });

  describe('uploadThumbnail', () => {
    const thumbnailUrl = urls.thumbnailUpload({ studioEndpointUrl, learningContextId: courseId, videoId: 'vid' });

    it('uploads the thumbnail for the current video and shows the uploaded one', async () => {
      axiosMock.onPost(thumbnailUrl).reply(200, { image_url: '/thumb.png' });
      const { result } = renderVideoEditorHook({ videoState: { videoId: 'vid' } });
      act(() => result.current.uploadThumbnail({ thumbnail: file('t.png') }));
      await waitFor(() => expect(result.current.state.thumbnail).toEqual(`${studioEndpointUrl}/thumb.png`));
    });

    it('does not show the blank thumbnail that replaces a deleted one', async () => {
      axiosMock.onPost(thumbnailUrl).reply(200, { image_url: '/blank.png' });
      const { result } = renderVideoEditorHook({ videoState: { videoId: 'vid', thumbnail: null } });
      act(() => result.current.uploadThumbnail({ thumbnail: file('t.png'), emptyCanvas: true }));
      await waitFor(() => expect(axiosMock.history.post).toHaveLength(1));
      expect(result.current.state.thumbnail).toBeNull();
    });

    it('logs a failed upload', async () => {
      const consoleLog = jest.spyOn(console, 'log').mockImplementation(() => {});
      axiosMock.onPost(thumbnailUrl).reply(500);
      const { result } = renderVideoEditorHook({ videoState: { videoId: 'vid', thumbnail: 'old' } });
      act(() => result.current.uploadThumbnail({ thumbnail: file('t.png') }));
      await waitFor(() => expect(consoleLog).toHaveBeenCalled());
      expect(result.current.state.thumbnail).toEqual('old');
      consoleLog.mockRestore();
    });
  });

  describe('uploadHandout', () => {
    const assetsUrl = urls.courseAssets({ studioEndpointUrl, learningContextId: courseId });

    it('uploads the handout and sets it', async () => {
      axiosMock.onPost(assetsUrl).reply(200, { asset: { url: '/asset-v1:x+type@asset+block@h.pdf' } });
      const { result } = renderVideoEditorHook();
      act(() => result.current.uploadHandout({ file: file('h.pdf') }));
      await waitFor(() => expect(result.current.state.handout).toEqual('/asset-v1:x+type@asset+block@h.pdf'));
      expect(result.current.isHandoutUploadError).toBe(false);
    });

    it('reports a failed upload', async () => {
      axiosMock.onPost(assetsUrl).reply(500);
      const { result } = renderVideoEditorHook();
      act(() => result.current.uploadHandout({ file: file('h.pdf') }));
      await waitFor(() => expect(result.current.isHandoutUploadError).toBe(true));
      expect(result.current.state.handout).toBeNull();
    });
  });

  describe('transcripts', () => {
    it('uploads a transcript and replaces the unset placeholder with its language', async () => {
      axiosMock.onPost(transcriptUrl).reply(200, { edx_video_id: 'vid' });
      const { result } = renderVideoEditorHook({ videoState: { videoId: 'vid', transcripts: ['en', ''] } });
      act(() => result.current.uploadTranscript({ language: 'fr', file: file('fr.srt') }));
      await waitFor(() => expect(result.current.state.transcripts).toEqual(['en', 'fr']));
      expect(result.current.state.videoId).toEqual('vid');
      expect(axiosMock.history.post[0].data.get('language_code')).toEqual('fr');
    });

    it('adopts the video id of the first uploaded transcript', async () => {
      axiosMock.onPost(transcriptUrl).reply(200, { edx_video_id: 'new-id' });
      const { result } = renderVideoEditorHook({ videoState: { videoId: '', transcripts: [] } });
      act(() => result.current.uploadTranscript({ language: 'en', file: file('en.srt') }));
      await waitFor(() => expect(result.current.state.videoId).toEqual('new-id'));
      expect(result.current.state.transcripts).toEqual(['en']);
    });

    it('reports a failed upload', async () => {
      axiosMock.onPost(transcriptUrl).reply(500);
      const { result } = renderVideoEditorHook({ videoState: { videoId: 'vid', transcripts: [''] } });
      act(() => result.current.uploadTranscript({ language: 'en', file: file('en.srt') }));
      await waitFor(() => expect(result.current.isTranscriptUploadError).toBe(true));
      expect(result.current.state.transcripts).toEqual(['']);
    });

    it('deletes a transcript', async () => {
      axiosMock.onDelete(transcriptUrl).reply(200);
      const { result } = renderVideoEditorHook({ videoState: { videoId: 'vid', transcripts: ['en', 'fr'] } });
      act(() => result.current.deleteTranscript({ language: 'en' }));
      await waitFor(() => expect(result.current.state.transcripts).toEqual(['fr']));
    });

    it('reports a failed delete', async () => {
      axiosMock.onDelete(transcriptUrl).reply(500);
      const { result } = renderVideoEditorHook({ videoState: { videoId: 'vid', transcripts: ['en'] } });
      act(() => result.current.deleteTranscript({ language: 'en' }));
      await waitFor(() => expect(result.current.isTranscriptDeleteError).toBe(true));
      expect(result.current.state.transcripts).toEqual(['en']);
    });

    it('moves a transcript to another language', async () => {
      axiosMock.onGet(`${transcriptUrl}?language_code=en`).reply(200, 'subtitles');
      axiosMock.onPost(transcriptUrl).reply(200, {});
      const { result } = renderVideoEditorHook({ videoState: { videoId: 'vid', transcripts: ['en', 'es'] } });
      act(() => result.current.updateTranscriptLanguage({ newLanguageCode: 'fr', languageBeforeChange: 'en' }));
      await waitFor(() => expect(result.current.state.transcripts).toEqual(['es', 'fr']));
    });

    it('leaves the transcripts alone when moving one fails', async () => {
      axiosMock.onGet(`${transcriptUrl}?language_code=en`).reply(500);
      const { result } = renderVideoEditorHook({ videoState: { videoId: 'vid', transcripts: ['en'] } });
      act(() => result.current.updateTranscriptLanguage({ newLanguageCode: 'fr', languageBeforeChange: 'en' }));
      await waitFor(() => expect(axiosMock.history.get.some((r) => r.url?.includes('language_code=en'))).toBe(true));
      expect(result.current.state.transcripts).toEqual(['en']);
    });

    it('replaces a transcript by deleting it and uploading the new file', async () => {
      axiosMock.onDelete(transcriptUrl).reply(200);
      axiosMock.onPost(transcriptUrl).reply(200, { edx_video_id: 'vid' });
      const { result } = renderVideoEditorHook({ videoState: { videoId: 'vid', transcripts: ['en'] } });
      act(() => result.current.replaceTranscript({ newFile: file('new.srt'), newFilename: 'new.srt', language: 'en' }));
      await waitFor(() => expect(axiosMock.history.post).toHaveLength(1));
      expect(axiosMock.history.delete).toHaveLength(1);
      expect(axiosMock.history.post[0].data.get('file').name).toEqual('new.srt');
      expect(result.current.state.transcripts).toEqual(['en']);
    });

    it('does not upload the replacement when deleting the old transcript fails', async () => {
      axiosMock.onDelete(transcriptUrl).reply(500);
      const { result } = renderVideoEditorHook({ videoState: { videoId: 'vid', transcripts: ['en'] } });
      act(() => result.current.replaceTranscript({ newFile: file('new.srt'), language: 'en' }));
      await waitFor(() => expect(result.current.isTranscriptDeleteError).toBe(true));
      expect(axiosMock.history.post).toHaveLength(0);
    });

    it('sends library transcript requests to the handler url', async () => {
      axiosMock.onGet(urls.boundHandlerUrl({
        studioEndpointUrl,
        blockId: libraryBlockId,
        handlerName: 'studio_transcript',
      })).reply(200, { handler_url: 'http://handler/' });
      axiosMock.onPost('http://handler/translation').reply(200, { edx_video_id: 'vid' });
      const { result } = renderVideoEditorHook({
        learningContextId: libraryId,
        videoState: { videoId: 'vid', transcripts: [] },
      });
      act(() => result.current.uploadTranscript({ language: 'en', file: file('en.srt') }));
      await waitFor(() => expect(result.current.state.transcripts).toEqual(['en']));
    });
  });

  describe('YouTube transcript import', () => {
    const youtubeUrl = 'https://youtu.be/yOuTuBEiD';

    it('checks the video the editor opened with, and allows importing when the check says so', async () => {
      axiosMock.onGet(/\/transcripts\/check/).reply(200, { command: 'import' });
      const { result } = renderVideoEditorHook({ videoState: { videoId: 'vid', videoSource: youtubeUrl } });
      await waitFor(() => expect(result.current.state.allowTranscriptImport).toBe(true));
      expect(decodeURIComponent(axiosMock.history.get[0].url!)).toContain('"video":"yOuTuBEiD"');
    });

    it('does not allow importing when the check says no', async () => {
      axiosMock.onGet(/\/transcripts\/check/).reply(200, { command: 'found' });
      const { result } = renderVideoEditorHook({ videoState: { videoId: 'vid', videoSource: youtubeUrl } });
      await waitFor(() => expect(axiosMock.history.get).toHaveLength(1));
      expect(result.current.state.allowTranscriptImport).toBe(false);
    });

    it('does not check a video that is not on YouTube', () => {
      renderVideoEditorHook({ videoState: { videoId: 'vid', videoSource: 'http://video.mp4' } });
      expect(axiosMock.history.get).toHaveLength(0);
    });

    it('checks a YouTube video entered later', async () => {
      axiosMock.onGet(/\/transcripts\/check/).reply(200, { command: 'import' });
      const { result } = renderVideoEditorHook({ videoState: { videoId: 'vid', videoSource: '' } });
      act(() => result.current.checkTranscriptsForImport({ videoId: 'vid', youTubeId: 'other' }));
      await waitFor(() => expect(result.current.state.allowTranscriptImport).toBe(true));
      expect(decodeURIComponent(axiosMock.history.get[0].url!)).toContain('"video":"other"');
    });

    it('imports the transcript, adding English and adopting the video id', async () => {
      axiosMock.onGet(/\/transcripts\/check/).reply(200, { command: 'import' });
      axiosMock.onGet(/\/transcripts\/replace/).reply(200, { edx_video_id: 'imported' });
      const { result } = renderVideoEditorHook({
        videoState: { videoId: '', videoSource: youtubeUrl, transcripts: [''] },
      });
      act(() => result.current.importTranscript());
      await waitFor(() => expect(result.current.state.transcripts).toEqual(['en']));
      expect(result.current.state.videoId).toEqual('imported');
    });

    it('keeps the video id it has when importing', async () => {
      axiosMock.onGet(/\/transcripts\/check/).reply(200, { command: 'import' });
      axiosMock.onGet(/\/transcripts\/replace/).reply(200, { edx_video_id: 'imported' });
      const { result } = renderVideoEditorHook({ videoState: { videoId: 'vid', videoSource: youtubeUrl } });
      act(() => result.current.importTranscript());
      await waitFor(() => expect(result.current.state.transcripts).toEqual(['en']));
      expect(result.current.state.videoId).toEqual('vid');
    });

    it('leaves the transcripts alone when importing fails', async () => {
      axiosMock.onGet(/\/transcripts\/check/).reply(200, { command: 'import' });
      axiosMock.onGet(/\/transcripts\/replace/).reply(500);
      const { result } = renderVideoEditorHook({ videoState: { videoId: 'vid', videoSource: youtubeUrl } });
      act(() => result.current.importTranscript());
      await waitFor(() => expect(axiosMock.history.get.some((r) => r.url?.includes('replace'))).toBe(true));
      expect(result.current.state.transcripts).toEqual([]);
    });
  });
});
