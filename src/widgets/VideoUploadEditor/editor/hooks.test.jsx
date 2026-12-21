import { act, initializeMocks, renderHook } from '@src/testUtils';
import { makeEditorWrapper } from '@src/editors/editorTestRender';
import * as urls from '@src/editors/data/services/cms/urls';
import * as hooks from './hooks';
import * as appHooks from '@src/editors/hooks';

const mockRouterNavigate = jest.fn();
jest.mock('@src/editors/hooks', () => ({
  navigateTo: jest.fn(),
  useNavigateTo: () => mockRouterNavigate,
}));

const learningContextId = 'course-v1:Org+TS100+24';
const blockId = 'block-v1:Org+TS100+24+type@video+block@123';
const videosUrl = urls.courseVideos({ learningContextId });

const wrapper = () =>
  makeEditorWrapper({
    learningContextId,
    blockId,
    blockType: 'video_upload',
  });

const fileData = (name) => {
  const data = new FormData();
  data.append('file', new File(['video'], name, { type: 'video/mp4' }));
  return data;
};

describe('VideoUploadEditor hooks', () => {
  let axiosMock;
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  describe('postUploadRedirect', () => {
    const navigateTo = jest.fn();
    const context = { learningContextId: 'course-v1:test', blockId: 'block-123', navigateTo };
    it('returns a function that navigates to the video editor', () => {
      hooks.postUploadRedirect(context)('test-video-url');
      expect(navigateTo).toHaveBeenCalledWith(
        '/course/course-v1:test/editor/video/block-123?selectedVideoUrl=test-video-url',
      );
    });

    it('uses custom uploadType in URL if provided', () => {
      hooks.postUploadRedirect(context, 'customType')('test-video-url');
      expect(navigateTo).toHaveBeenCalledWith(
        '/course/course-v1:test/editor/video/block-123?customType=test-video-url',
      );
    });

    it('calls onUpload instead, when given', () => {
      const onUpload = jest.fn();
      hooks.postUploadRedirect(context, 'selectedVideoId', onUpload)('vid');
      expect(onUpload).toHaveBeenCalledWith('vid', 'course-v1:test', 'block-123');
      expect(navigateTo).not.toHaveBeenCalled();
    });
  });

  describe('useOnVideoUpload', () => {
    it('opens the video editor through the router, with the ids from the editor context', () => {
      const { result } = renderHook(() => hooks.useOnVideoUpload('selectedVideoId'), { wrapper: wrapper() });
      result.current('vid');
      expect(mockRouterNavigate).toHaveBeenCalledWith(
        `/course/${learningContextId}/editor/video/${blockId}?selectedVideoId=vid`,
      );
      expect(appHooks.navigateTo).not.toHaveBeenCalled();
    });
  });

  describe('useUploadVideo', () => {
    let fetchSpy;
    beforeEach(() => {
      fetchSpy = jest.fn().mockResolvedValue({ ok: true });
      global.fetch = fetchSpy;
    });

    it('registers the files, uploads each one, and redirects with its video id', async () => {
      axiosMock.onPost(videosUrl).reply(200, {
        files: [{ file_name: 'a.mp4', edx_video_id: 'vid-a', upload_url: 'http://upload/a' }],
      });
      const setLoadSpinner = jest.fn();
      const postUploadRedirect = jest.fn();
      const onUploadError = jest.fn();
      const { result } = renderHook(() => hooks.useUploadVideo({ onUploadError }), { wrapper: wrapper() });
      await act(async () => {
        result.current({ supportedFiles: [fileData('a.mp4')], setLoadSpinner, postUploadRedirect });
      });
      await act(() =>
        new Promise((resolve) => {
          setTimeout(resolve, 0);
        })
      );
      expect(JSON.parse(axiosMock.history.post[0].data)).toEqual({
        files: [{ file_name: 'a.mp4', content_type: 'video/mp4' }],
      });
      expect(fetchSpy).toHaveBeenCalledWith('http://upload/a', expect.objectContaining({ method: 'PUT' }));
      expect(postUploadRedirect).toHaveBeenCalledWith('vid-a');
      expect(setLoadSpinner).toHaveBeenNthCalledWith(1, true);
      expect(setLoadSpinner).toHaveBeenLastCalledWith(false);
      expect(onUploadError).toHaveBeenCalledWith(false);
      expect(onUploadError).not.toHaveBeenCalledWith(true);
    });

    it('does not redirect when a file upload fails, or when the course returns an unknown file', async () => {
      const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
      fetchSpy.mockResolvedValue({ ok: false });
      axiosMock.onPost(videosUrl).reply(200, {
        files: [
          { file_name: 'a.mp4', edx_video_id: 'vid-a', upload_url: 'http://upload/a' },
          { file_name: 'unknown.mp4', edx_video_id: 'vid-x', upload_url: 'http://upload/x' },
        ],
      });
      const setLoadSpinner = jest.fn();
      const postUploadRedirect = jest.fn();
      const { result } = renderHook(() => hooks.useUploadVideo(), { wrapper: wrapper() });
      await act(async () => {
        result.current({ supportedFiles: [fileData('a.mp4')], setLoadSpinner, postUploadRedirect });
      });
      await act(() =>
        new Promise((resolve) => {
          setTimeout(resolve, 0);
        })
      );
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(postUploadRedirect).not.toHaveBeenCalled();
      expect(setLoadSpinner).toHaveBeenLastCalledWith(false);
      expect(consoleError).toHaveBeenCalled();
      consoleError.mockRestore();
    });

    it('reports a failure to register the upload', async () => {
      axiosMock.onPost(videosUrl).reply(500);
      const setLoadSpinner = jest.fn();
      const onUploadError = jest.fn();
      const { result } = renderHook(() => hooks.useUploadVideo({ onUploadError }), { wrapper: wrapper() });
      await act(async () => {
        result.current({ supportedFiles: [fileData('a.mp4')], setLoadSpinner, postUploadRedirect: jest.fn() });
      });
      await act(() =>
        new Promise((resolve) => {
          setTimeout(resolve, 0);
        })
      );
      expect(onUploadError).toHaveBeenLastCalledWith(true);
      expect(fetchSpy).not.toHaveBeenCalled();
      // As before, the spinner is left on
      expect(setLoadSpinner).toHaveBeenLastCalledWith(true);
    });
  });

  describe('useHistoryGoBack', () => {
    it('returns a function that calls window.history.back', () => {
      window.history.back = jest.fn();
      const goBack = hooks.useHistoryGoBack();
      goBack();
      expect(window.history.back).toHaveBeenCalled();
    });
  });
});
