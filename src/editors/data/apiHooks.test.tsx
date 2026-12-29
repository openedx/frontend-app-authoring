import { getConfig } from '@edx/frontend-platform';
import { focusManager, type QueryClient } from '@tanstack/react-query';
import type MockAdapter from 'axios-mock-adapter';
import { act, initializeMocks, renderHook, waitFor } from '@src/testUtils';
import { makeEditorWrapper, type EditorTestOptions } from '@src/editors/editorTestRender';
import { useEditorContext } from '@src/editors/EditorContext';
import { getCreateLibraryBlockUrl, getXBlockAssetsApiUrl } from '@src/library-authoring/data/api';
import * as urls from './services/cms/urls';
import {
  editorQueryKeys,
  makeDefinitionId,
  selectProblemDefaultSettings,
  useAdvancedSettings,
  useBatchUploadAssets,
  useBlockAncestors,
  useBlockTitle,
  useCourseDetails,
  useCreateBlock,
  useDeleteTranscript,
  useEditorBlock,
  useEditorImages,
  useHandlerUrl,
  useImportTranscript,
  useIsEditorInitialized,
  useProblemDefaultSettings,
  useReturnUrl,
  useSaveBlock,
  useStudioView,
  useTranscriptImportCheck,
  useUpdateTranscriptLanguage,
  useUploadAsset,
  useUploadThumbnail,
  useUploadTranscript,
  useUploadVideo,
  useVideoFeatures,
  useVideos,
} from './apiHooks';

const studioBaseUrl = () => getConfig().STUDIO_BASE_URL;
const courseId = 'course-v1:Org+TS100+24';
const courseBlockId = 'block-v1:Org+TS100+24+type@html+block@123';
const libraryId = 'lib:Org:lib1';
const libraryBlockId = 'lb:Org:lib1:html:123';
const unitId = 'block-v1:Org+TS100+24+type@vertical+block@unit';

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
let queryClient: QueryClient;

const renderEditorHook = <T,>(hook: () => T, options: EditorTestOptions = course) => (
  renderHook(hook, { wrapper: makeEditorWrapper(options) })
);

const blockFields = { display_name: 'My Text', data: '<p>Hi</p>', metadata: { display_name: 'My Text' } };
const ancestors = {
  ancestors: [{
    id: unitId,
    display_name: 'Unit',
    category: 'vertical',
    has_children: true,
  }],
};

describe('editor apiHooks', () => {
  beforeEach(() => {
    ({ axiosMock, queryClient } = initializeMocks());
  });

  describe('block queries', () => {
    it('loads a course block and its ancestors', async () => {
      axiosMock.onGet(urls.block({ blockId: courseBlockId })).reply(200, blockFields);
      axiosMock.onGet(urls.blockAncestor({ blockId: courseBlockId })).reply(200, ancestors);
      const { result } = renderEditorHook(() => ({
        block: useEditorBlock(),
        ancestors: useBlockAncestors(),
        initialized: useIsEditorInitialized(),
        returnUrl: useReturnUrl(),
      }));
      expect(result.current.initialized).toBe(false);
      await waitFor(() => expect(result.current.initialized).toBe(true));
      expect(result.current.block.data).toEqual(blockFields);
      expect(result.current.ancestors.data).toEqual(ancestors);
      expect(result.current.returnUrl).toEqual(`${studioBaseUrl()}/container/${unitId}#${courseBlockId}`);
    });

    it('loads a library block, without ancestors', async () => {
      axiosMock.onGet(urls.block({ blockId: libraryBlockId })).reply(200, blockFields);
      const { result } = renderEditorHook(() => ({
        block: useEditorBlock(),
        ancestors: useBlockAncestors(),
        initialized: useIsEditorInitialized(),
        returnUrl: useReturnUrl(),
      }), library);
      await waitFor(() => expect(result.current.initialized).toBe(true));
      expect(result.current.block.data).toEqual(blockFields);
      expect(result.current.ancestors.fetchStatus).toEqual('idle');
      expect(result.current.returnUrl).toEqual('');
      expect(axiosMock.history.get.length).toEqual(1);
    });

    it('fetches nothing when creating a new block, and is initialized right away', () => {
      const { result } = renderEditorHook(() => ({
        block: useEditorBlock(),
        studioView: useStudioView(),
        images: useEditorImages(),
        initialized: useIsEditorInitialized(),
      }), { ...library, blockId: '' });
      expect(result.current.initialized).toBe(true);
      expect(result.current.block.fetchStatus).toEqual('idle');
      expect(result.current.studioView.fetchStatus).toEqual('idle');
      expect(result.current.images.fetchStatus).toEqual('idle');
      expect(axiosMock.history.get.length).toEqual(0);
    });

    it('gives the saved title until the user changes it', async () => {
      axiosMock.onGet(urls.block({ blockId: courseBlockId })).reply(200, blockFields);
      const { result } = renderEditorHook(() => ({
        title: useBlockTitle(),
        setEditedTitle: useEditorContext().setEditedTitle,
      }));
      expect(result.current.title).toBeNull();
      await waitFor(() => expect(result.current.title).toEqual('My Text'));
      act(() => result.current.setEditedTitle('A new title'));
      expect(result.current.title).toEqual('A new title');
    });

    it('reports a failed block request', async () => {
      axiosMock.onGet(urls.block({ blockId: courseBlockId })).reply(404);
      const { result } = renderEditorHook(() => useEditorBlock());
      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(result.current.error?.response?.status).toEqual(404);
    });

    it('does not try a failed block request again, even when the app retries queries', async () => {
      queryClient.setDefaultOptions({ queries: { retry: 3, retryDelay: 0 } });
      const blockUrl = urls.block({ blockId: courseBlockId });
      axiosMock.onGet(blockUrl).replyOnce(500);
      axiosMock.onGet(blockUrl).reply(200, blockFields);
      const { result } = renderEditorHook(() => useEditorBlock());
      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(axiosMock.history.get.filter((request) => request.url === blockUrl)).toHaveLength(1);
    });

    it('loads the block once: not again on window focus, nor when another component starts using it', async () => {
      const blockUrl = urls.block({ blockId: courseBlockId });
      axiosMock.onGet(blockUrl).replyOnce(500);
      axiosMock.onGet(blockUrl).reply(200, blockFields);
      const first = renderEditorHook(() => useEditorBlock());
      await waitFor(() => expect(first.result.current.isError).toBe(true));

      act(() => {
        focusManager.setFocused(false);
        focusManager.setFocused(true);
      });
      focusManager.setFocused(undefined);
      renderHook(() => useEditorBlock(), { wrapper: makeEditorWrapper(course) });

      await new Promise((resolve) => {
        setTimeout(resolve, 20);
      });
      expect(axiosMock.history.get.filter((request) => request.url === blockUrl)).toHaveLength(1);
      expect(first.result.current.isError).toBe(true);
    });

    it('stays initialized if the block is fetched again and that fails', async () => {
      const blockUrl = urls.block({ blockId: courseBlockId });
      axiosMock.onGet(blockUrl).replyOnce(200, blockFields);
      axiosMock.onGet(blockUrl).reply(500);
      axiosMock.onGet(urls.blockAncestor({ blockId: courseBlockId })).reply(200, ancestors);
      const { result } = renderEditorHook(() => ({
        block: useEditorBlock(),
        initialized: useIsEditorInitialized(),
      }));
      await waitFor(() => expect(result.current.initialized).toBe(true));

      act(() => {
        void queryClient.refetchQueries(); // eslint-disable-line no-void
      });

      await waitFor(() => expect(result.current.block.isError).toBe(true));
      expect(result.current.initialized).toBe(true);
    });

    it('loads the studio view', async () => {
      axiosMock.onGet(urls.blockStudioView({ blockId: courseBlockId })).reply(200, { html: 'x' });
      const { result } = renderEditorHook(() => useStudioView());
      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(result.current.data).toEqual({ html: 'x' });
    });

    it('keys queries by block, and drops them when the editor closes', async () => {
      const otherBlockId = 'block-v1:Org+TS100+24+type@html+block@456';
      axiosMock.onGet(urls.block({ blockId: courseBlockId })).reply(200, blockFields);
      axiosMock.onGet(urls.block({ blockId: otherBlockId })).reply(200, {
        ...blockFields,
        display_name: 'Other',
      });

      const first = renderEditorHook(() => useEditorBlock());
      await waitFor(() => expect(first.result.current.data?.display_name).toEqual('My Text'));
      const second = renderEditorHook(() => useEditorBlock(), { ...course, blockId: otherBlockId });
      await waitFor(() => expect(second.result.current.data?.display_name).toEqual('Other'));

      first.unmount();
      second.unmount();
      await waitFor(() => (
        expect(queryClient.getQueryData(editorQueryKeys.blockFields(courseId, courseBlockId))).toBeUndefined()
      ));
    });

    it('builds a course handler url, and asks the server for a library one', async () => {
      const course1 = renderEditorHook(() => useHandlerUrl('studio_transcript'));
      await waitFor(() => expect(course1.result.current.isSuccess).toBe(true));
      expect(course1.result.current.data).toEqual(
        urls.handlerUrl({ blockId: courseBlockId, handlerName: 'studio_transcript' }),
      );

      axiosMock.onGet(
        urls.boundHandlerUrl({ blockId: libraryBlockId, handlerName: 'studio_transcript' }),
      )
        .reply(200, { handler_url: 'http://handler/' });
      const library1 = renderEditorHook(() => useHandlerUrl('studio_transcript'), library);
      await waitFor(() => expect(library1.result.current.data).toEqual('http://handler/'));
    });
  });

  describe('learning context queries', () => {
    it('loads course details', async () => {
      axiosMock.onGet(urls.courseDetailsUrl({ learningContextId: courseId }))
        .reply(200, { license: 'all-rights-reserved' });
      const { result } = renderEditorHook(() => useCourseDetails());
      await waitFor(() => expect(result.current.data).toEqual({ license: 'all-rights-reserved' }));
    });

    it('loads the course videos as a list', async () => {
      const videos = [{ edx_video_id: 'v1', client_video_id: 'video.mp4' }];
      axiosMock.onGet(urls.courseVideos({ learningContextId: courseId })).reply(200, { videos });
      const { result } = renderEditorHook(() => useVideos());
      await waitFor(() => expect(result.current.data).toEqual(videos));
    });

    it('picks the problem defaults out of the advanced settings', async () => {
      const settings = {
        max_attempts: { value: 3 },
        showanswer: { value: 'always' },
        show_reset_button: { value: true },
        rerandomize: { value: 'never' },
        other_setting: { value: 'ignored' },
      };
      axiosMock.onGet(urls.courseAdvanceSettings({ learningContextId: courseId }))
        .reply(200, settings);
      const { result } = renderEditorHook(() => ({
        all: useAdvancedSettings(),
        defaults: useProblemDefaultSettings(),
      }));
      await waitFor(() => expect(result.current.defaults.isSuccess).toBe(true));
      expect(result.current.all.data).toEqual(settings);
      expect(result.current.defaults.data).toEqual({
        max_attempts: 3,
        showanswer: 'always',
        show_reset_button: true,
        rerandomize: 'never',
      });
      expect(selectProblemDefaultSettings({})).toEqual({});
    });

    it('resolves course-only data to empty values for libraries, without a request', async () => {
      const { result } = renderEditorHook(() => ({
        details: useCourseDetails(),
        videos: useVideos(),
        defaults: useProblemDefaultSettings(),
      }), library);
      await waitFor(() => expect(result.current.defaults.isSuccess).toBe(true));
      await waitFor(() => expect(result.current.videos.isSuccess).toBe(true));
      await waitFor(() => expect(result.current.details.isSuccess).toBe(true));
      expect(result.current.details.data).toEqual({});
      expect(result.current.videos.data).toEqual([]);
      expect(result.current.defaults.data).toEqual({});
      expect(axiosMock.history.get.length).toEqual(0);
    });

    it('loads the video features', async () => {
      const features = { allowThumbnailUpload: true, videoSharingEnabled: false };
      axiosMock.onGet(urls.videoFeatures()).reply(200, features);
      const { result } = renderEditorHook(() => useVideoFeatures());
      await waitFor(() => expect(result.current.data).toEqual(features));
    });
  });

  describe('images', () => {
    const asset = (id: string) => ({
      id,
      display_name: `${id}.png`,
      date_added: 'Jan 05, 2024 at 10:00 UTC',
      url: `/asset/${id}`,
    });

    it('loads course images page by page and merges them', async () => {
      const assetsUrl = urls.courseAssets({ learningContextId: courseId });
      axiosMock.onGet(assetsUrl, { params: { asset_type: 'Images', page: 0 } })
        .reply(200, { assets: [asset('a')], totalCount: 2 });
      axiosMock.onGet(assetsUrl, { params: { asset_type: 'Images', page: 1 } })
        .reply(200, { assets: [asset('b')], totalCount: 2 });

      const { result } = renderEditorHook(() => useEditorImages());
      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(Object.keys(result.current.data!.images)).toEqual(['a']);
      expect(result.current.data!.imageCount).toEqual(2);
      expect(result.current.data!.images.a.displayName).toEqual('a.png');
      expect(typeof result.current.data!.images.a.dateAdded).toEqual('number');
      expect(result.current.hasNextPage).toBe(true);

      await act(() => result.current.fetchNextPage());
      await waitFor(() => expect(Object.keys(result.current.data!.images)).toEqual(['a', 'b']));
      expect(result.current.hasNextPage).toBe(false);
    });

    it('loads the image files of a library block', async () => {
      axiosMock.onGet(getXBlockAssetsApiUrl(libraryBlockId)).reply(200, {
        files: [
          { path: 'static/pic.png', url: 'http://x/static/pic.png', size: 1 },
          { path: 'static/doc.pdf', url: 'http://x/static/doc.pdf', size: 1 },
        ],
      });
      const { result } = renderEditorHook(() => useEditorImages(), library);
      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(result.current.data).toEqual({
        images: {
          'pic.png': expect.objectContaining({ displayName: 'pic.png', portableUrl: 'static/pic.png' }),
        },
        imageCount: 1,
      });
      expect(result.current.hasNextPage).toBe(false);
    });
  });

  describe('block mutations', () => {
    it('saves a block, tells the course outline, and resolves to the response', async () => {
      const saveUrl = urls.block({ blockId: courseBlockId });
      axiosMock.onPost(saveUrl).reply(200, { id: courseBlockId });
      const onStorage = jest.fn();
      window.addEventListener('storage', onStorage);

      const { result } = renderEditorHook(() => useSaveBlock());
      let response;
      await act(async () => {
        response = await result.current.mutateAsync({ content: '<p>new</p>', title: 'New title' });
      });

      expect(response).toEqual({ id: courseBlockId });
      expect(JSON.parse(axiosMock.history.post[0].data)).toEqual(expect.objectContaining({
        data: '<p>new</p>',
        id: courseBlockId,
        metadata: { display_name: 'New title' },
      }));
      expect(onStorage).toHaveBeenCalledWith(
        expect.objectContaining({ key: 'courseRefreshTriggerOnComponentEditSave' }),
      );
      window.removeEventListener('storage', onStorage);
    });

    it('saves a block that was just created under its new id', async () => {
      const newBlockId = 'lb:Org:lib1:html:new';
      axiosMock.onPost(urls.block({ blockId: newBlockId })).reply(200, {});
      const { result } = renderEditorHook(() => useSaveBlock(), { ...library, blockId: '' });
      await act(() => result.current.mutateAsync({ content: 'x', title: 't', blockId: newBlockId }));
      expect(axiosMock.history.post[0].url).toEqual(urls.block({ blockId: newBlockId }));
    });

    it('reports a failed save', async () => {
      axiosMock.onPost(urls.block({ blockId: courseBlockId })).reply(500);
      const { result } = renderEditorHook(() => useSaveBlock());
      await act(async () => {
        await expect(result.current.mutateAsync({ content: 'x', title: 't' })).rejects.toThrow(
          'Request failed with status code 500',
        );
      });
      await waitFor(() => expect(result.current.isError).toBe(true));
      act(() => result.current.reset());
      await waitFor(() => expect(result.current.isIdle).toBe(true));
    });

    it('creates a library block', async () => {
      axiosMock.onPost(getCreateLibraryBlockUrl(libraryId)).reply(200, {
        id: 'lb:Org:lib1:html:my-text-1',
        block_type: 'html',
      });
      const { result } = renderEditorHook(() => useCreateBlock(), { ...library, blockId: '' });
      let created;
      await act(async () => {
        created = await result.current.mutateAsync({ title: 'My Text!' });
      });
      expect(created).toEqual(expect.objectContaining({ id: 'lb:Org:lib1:html:my-text-1', blockType: 'html' }));
      const body = JSON.parse(axiosMock.history.post[0].data);
      expect(body.block_type).toEqual('html');
      expect(body.definition_id).toMatch(/^my-text-[0-9a-f]+$/);
    });

    it('makes definition ids from titles', () => {
      expect(makeDefinitionId('Hello World', 'html')).toMatch(/^hello-world-[0-9a-f]{12}$/);
      expect(makeDefinitionId(null, 'html')).toMatch(/^[0-9a-f-]{36}$/);
      expect(makeDefinitionId('!!!', 'html')).toMatch(/^[0-9a-f-]{36}$/);
      expect(makeDefinitionId('Single select', 'problem')).toMatch(/^[0-9a-f-]{36}$/);
    });

    it.each([
      ['accented', 'Québec', 'québec'],
      ['decomposed accented', 'Que\u0301bec', 'québec'],
      ['non-Latin', 'Αθήνα', 'αθήνα'],
      ['mixed', 'Lesson 1: 東京 & Αθήνα!', 'lesson-1-東京-αθήνα'],
      ['underscored', 'Été_2026', 'été_2026'],
      ['non-ASCII digit', 'درس ٣', 'درس-٣'],
      // The backend's slug validator rejects combining marks, and NFKC cannot compose these ones into letters.
      ['Hindi', 'हिन्दी', 'हनद'],
      ['Thai', 'ที่นี่', 'ทน'],
      // These are numbers, but the database constraint on component codes rejects them.
      ['circled number', '❶ Intro', 'intro'],
    ])('keeps unicode letters and numbers in the definition id of a title: %s', (_, title, slug) => {
      const definitionId = makeDefinitionId(title, 'html');
      expect(definitionId.replace(/-[0-9a-f]{12}$/, '')).toEqual(slug);
      expect(definitionId).toMatch(/-[0-9a-f]{12}$/);
    });

    it.each(['«…» — ¿?', '🎉🎉', '\u0e48\u0301'])(
      'falls back to a UUID for a title with nothing usable: %s',
      (title) => {
        expect(makeDefinitionId(title, 'html')).toMatch(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/);
      },
    );

    it('uploads an asset to a course and camel-cases it', async () => {
      axiosMock.onPost(urls.courseAssets({ learningContextId: courseId }))
        .reply(200, { asset: { display_name: 'pic.png', portable_url: '/static/pic.png', url: '/asset/pic.png' } });
      const { result } = renderEditorHook(() => useUploadAsset());
      let asset;
      await act(async () => {
        asset = await result.current.mutateAsync(new File(['abc'], 'pic.png', { type: 'image/png' }));
      });
      expect(asset).toEqual({ displayName: 'pic.png', portableUrl: '/static/pic.png', url: '/asset/pic.png' });
    });

    it('uploads an asset to a library block', async () => {
      axiosMock.onPut(urls.libraryAssets({ blockId: libraryBlockId, assetName: 'pic.png' }))
        .reply(200, { path: 'static/pic.png', url: 'http://x/static/pic.png', size: 3 });
      const { result } = renderEditorHook(() => useUploadAsset(), library);
      let asset;
      await act(async () => {
        asset = await result.current.mutateAsync(new File(['abc'], 'pic.png', { type: 'image/png' }));
      });
      expect(asset).toEqual(expect.objectContaining({ displayName: 'pic.png', portableUrl: 'static/pic.png' }));
    });

    it('fetches the images again after an upload', async () => {
      const picture = { path: 'static/pic.png', url: 'http://x/static/pic.png', size: 3 };
      axiosMock.onGet(getXBlockAssetsApiUrl(libraryBlockId)).replyOnce(200, { files: [] });
      axiosMock.onGet(getXBlockAssetsApiUrl(libraryBlockId)).reply(200, { files: [picture] });
      axiosMock.onPut(urls.libraryAssets({ blockId: libraryBlockId, assetName: 'pic.png' })).reply(200, picture);
      const { result } = renderEditorHook(() => ({ images: useEditorImages(), upload: useUploadAsset() }), library);
      await waitFor(() => expect(result.current.images.data?.imageCount).toEqual(0));

      await act(() => result.current.upload.mutateAsync(new File(['abc'], 'pic.png', { type: 'image/png' })));

      await waitFor(() => expect(Object.keys(result.current.images.data!.images)).toEqual(['pic.png']));
    });

    it('uploads the images of a new block and replaces their temporary links', async () => {
      const newBlockId = 'lb:Org:lib1:html:new';
      axiosMock.onPut(urls.libraryAssets({ blockId: newBlockId, assetName: 'pic.png' }))
        .reply(200, { path: 'static/pic.png', url: 'http://x/static/pic.png', size: 3 });
      const file = new File(['abc'], 'pic.png', { type: 'image/png' });
      const dataUrl = 'data:image/png;base64,YWJj';

      const { result } = renderEditorHook(() => useBatchUploadAssets(), { ...library, blockId: '' });
      let content;
      await act(async () => {
        content = await result.current.mutateAsync({
          blockId: newBlockId,
          files: [file],
          content: `<img src="${dataUrl}">`,
        });
      });
      expect(content).toEqual('<img src="/static/pic.png">');

      await act(async () => {
        content = await result.current.mutateAsync({
          blockId: newBlockId,
          files: [file],
          content: { olx: `<img src="${dataUrl}">`, settings: {} },
        });
      });
      expect(content).toEqual({ olx: '<img src="/static/pic.png">', settings: {} });
    });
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

    it('checks for and imports YouTube transcripts', async () => {
      axiosMock.onGet(/\/transcripts\/check/).reply(200, { command: 'import' });
      axiosMock.onGet(/\/transcripts\/replace/).reply(200, { edx_video_id: videoId });
      const { result } = renderEditorHook(() => ({
        check: useTranscriptImportCheck(videoId, 'yt123'),
        noCheck: useTranscriptImportCheck(videoId, null),
        importTranscript: useImportTranscript(),
      }));
      await waitFor(() => expect(result.current.check.data).toEqual({ command: 'import' }));
      expect(result.current.noCheck.fetchStatus).toEqual('idle');
      expect(axiosMock.history.get[0].url).toContain(encodeURIComponent('"video":"yt123"'));

      let imported;
      await act(async () => {
        imported = await result.current.importTranscript.mutateAsync({ youTubeId: 'yt123' });
      });
      expect(imported).toEqual({ edx_video_id: videoId });
    });

    it('registers video uploads and refreshes the video list', async () => {
      const videosUrl = urls.courseVideos({ learningContextId: courseId });
      const files = [{ file_name: 'a.mp4', edx_video_id: 'v1', upload_url: 'http://upload/a' }];
      axiosMock.onPost(videosUrl).reply(200, { files });
      axiosMock.onGet(videosUrl).reply(200, { videos: [] });
      const { result } = renderEditorHook(() => ({ videos: useVideos(), upload: useUploadVideo() }));
      await waitFor(() => expect(result.current.videos.isSuccess).toBe(true));
      expect(axiosMock.history.get.length).toEqual(1);

      let response;
      await act(async () => {
        response = await result.current.upload.mutateAsync({
          files: [{ file_name: 'a.mp4', content_type: 'video/mp4' }],
        });
      });
      expect(response).toEqual({ files });
      await waitFor(() => expect(axiosMock.history.get.length).toEqual(2));
    });
  });
});
