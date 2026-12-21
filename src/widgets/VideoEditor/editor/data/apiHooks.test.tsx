import { getSiteConfig } from '@openedx/frontend-base';
import type MockAdapter from 'axios-mock-adapter';
import { act, initializeMocks, renderHook } from '@src/testUtils';
import { makeEditorWrapper, type EditorTestOptions } from '@src/editors/editorTestRender';
import * as urls from '@src/editors/data/services/cms/urls';
import {
  useDeleteTranscript,
  useImportTranscript,
  useUpdateTranscriptLanguage,
  useUploadThumbnail,
  useUploadTranscript,
} from './apiHooks';

const studioBaseUrl = () => getSiteConfig().cmsBaseUrl;
const courseId = 'course-v1:Org+TS100+24';
const courseBlockId = 'block-v1:Org+TS100+24+type@html+block@123';
const libraryId = 'lib:Org:lib1';
const libraryBlockId = 'lb:Org:lib1:html:123';

const course: EditorTestOptions = {
  learningContextId: courseId,
  blockId: courseBlockId,
  blockType: 'html',
};
const library: EditorTestOptions = {
  learningContextId: libraryId,
  blockId: libraryBlockId,
  blockType: 'html',
};

let axiosMock: MockAdapter;

const renderEditorHook = <T,>(hook: () => T, options: EditorTestOptions = course) => (
  renderHook(hook, { wrapper: makeEditorWrapper(options) })
);

describe('video editor apiHooks', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  describe('video mutations', () => {
    const videoId = 'video-1';
    const transcriptUrl = urls.videoTranscripts({ blockId: courseBlockId });
    const libraryHandlerUrl = urls.boundHandlerUrl({
      blockId: libraryBlockId,
      handlerName: 'studio_transcript',
    });

    it('uploads a thumbnail and resolves to its absolute url', async () => {
      const thumbnailUrl = urls.thumbnailUpload({ learningContextId: courseId, videoId });
      axiosMock.onPost(thumbnailUrl).replyOnce(200, { image_url: '/thumb.png' });
      axiosMock.onPost(thumbnailUrl).replyOnce(200, { image_url: 'https://cdn/thumb.png' });
      const { result } = renderEditorHook(() => useUploadThumbnail());
      const thumbnail = new File(['x'], 'thumb.png');
      let url;
      await act(async () => {
        url = await result.current.mutateAsync({ thumbnail, videoId });
      });
      expect(url).toEqual(`${studioBaseUrl()}/thumb.png`);
      await act(async () => {
        url = await result.current.mutateAsync({ thumbnail, videoId });
      });
      expect(url).toEqual('https://cdn/thumb.png');
    });

    it('uploads, deletes and renames course transcripts', async () => {
      axiosMock.onPost(transcriptUrl).reply(200, { edx_video_id: videoId });
      axiosMock.onDelete(transcriptUrl).reply(200, {});
      axiosMock.onGet(`${transcriptUrl}?language_code=en`).reply(200, 'subtitles');
      const { result } = renderEditorHook(() => ({
        upload: useUploadTranscript(),
        remove: useDeleteTranscript(),
        rename: useUpdateTranscriptLanguage(),
      }));
      const transcript = new File(['x'], 'en.srt');

      let uploaded;
      await act(async () => {
        uploaded = await result.current.upload.mutateAsync({ transcript, videoId, language: 'en' });
      });
      expect(uploaded).toEqual({ edx_video_id: videoId });

      await act(() => result.current.remove.mutateAsync({ videoId, language: 'en' }));
      expect(axiosMock.history.delete.length).toEqual(1);

      await act(() =>
        result.current.rename.mutateAsync({ videoId, languageBeforeChange: 'en', newLanguageCode: 'fr' })
      );
      const renameBody = axiosMock.history.post[1].data as FormData;
      expect(renameBody.get('language_code')).toEqual('en');
      expect(renameBody.get('new_language_code')).toEqual('fr');
      expect((renameBody.get('file') as File).name).toEqual(`${videoId}_fr.srt`);
    });

    it('sends library transcript requests to the handler url the server issues', async () => {
      axiosMock.onGet(libraryHandlerUrl).reply(200, { handler_url: 'http://handler/' });
      axiosMock.onPost('http://handler/translation').reply(200, { edx_video_id: videoId });
      axiosMock.onDelete('http://handler/translation').reply(200, {});
      axiosMock.onGet('http://handler/translation?language_code=en').reply(200, 'subtitles');
      const { result } = renderEditorHook(() => ({
        upload: useUploadTranscript(),
        remove: useDeleteTranscript(),
        rename: useUpdateTranscriptLanguage(),
      }), library);
      const transcript = new File(['x'], 'en.srt');

      await act(() => result.current.upload.mutateAsync({ transcript, videoId, language: 'en' }));
      await act(() => result.current.remove.mutateAsync({ videoId, language: 'en' }));
      await act(() =>
        result.current.rename.mutateAsync({ videoId, languageBeforeChange: 'en', newLanguageCode: 'fr' })
      );

      expect(axiosMock.history.post.map((r) => r.url)).toEqual([
        'http://handler/translation',
        'http://handler/translation',
      ]);
      expect(axiosMock.history.delete.map((r) => r.url)).toEqual(['http://handler/translation']);
      expect((axiosMock.history.post[1].data as FormData).get('new_language_code')).toEqual('fr');
    });

    it('imports a YouTube transcript', async () => {
      axiosMock.onGet(/\/transcripts\/replace/).reply(200, { edx_video_id: videoId });
      const { result } = renderEditorHook(() => useImportTranscript());

      let imported;
      await act(async () => {
        imported = await result.current.mutateAsync({ youTubeId: 'yt123' });
      });
      expect(imported).toEqual({ edx_video_id: videoId });
    });
  });
});
