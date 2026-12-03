import { focusManager } from '@tanstack/react-query';
import {
  act,
  initializeMocks,
  renderHook,
  waitFor,
} from '@src/testUtils';
import { makeEditorWrapper, type EditorTestOptions } from '@src/editors/editorTestRender';
import * as urls from '@src/editors/data/services/cms/urls';
import { useCourseLicense, useInitialVideoState } from './hooks';

const studioEndpointUrl = 'http://studio.test';
const courseId = 'course-v1:Org+TS100+24';
const blockId = 'block-v1:Org+TS100+24+type@video+block@123';
const libraryId = 'lib:Org:lib1';

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];

const courseOptions: EditorTestOptions = {
  learningContextId: courseId,
  blockId,
  blockType: 'video',
  studioEndpointUrl,
};

const block = {
  display_name: 'Video',
  data: '',
  metadata: { edx_video_id: 'from-block', html5_sources: ['http://block.mp4'] },
};

const mockCourseBlock = () => {
  axiosMock.onGet(urls.block({ studioEndpointUrl, blockId })).reply(200, block);
  axiosMock.onGet(urls.blockStudioView({ studioEndpointUrl, blockId })).reply(200, { html: '' });
  axiosMock.onGet(urls.courseDetailsUrl({ studioEndpointUrl, learningContextId: courseId }))
    .reply(200, { license: 'all-rights-reserved' });
};

describe('useInitialVideoState', () => {
  let queryClient: ReturnType<typeof initializeMocks>['queryClient'];

  beforeEach(() => {
    ({ axiosMock, queryClient } = initializeMocks());
  });

  it('is null until the block, its studio view and the course details have loaded, then builds the state', async () => {
    mockCourseBlock();
    const { result } = renderHook(
      () => useInitialVideoState({}),
      { wrapper: makeEditorWrapper(courseOptions) },
    );
    expect(result.current).toBeNull();
    await waitFor(() => expect(result.current).not.toBeNull());
    // The course videos (not mocked here, so they fail) are only waited for when a video was picked.
    expect(result.current).toMatchObject({ videoId: 'from-block', videoSource: 'http://block.mp4' });
  });

  it('still builds the state when the studio view fails to load', async () => {
    mockCourseBlock();
    axiosMock.onGet(urls.blockStudioView({ studioEndpointUrl, blockId })).reply(500);
    const { result } = renderHook(
      () => useInitialVideoState({}),
      { wrapper: makeEditorWrapper(courseOptions) },
    );
    await waitFor(() => expect(result.current).not.toBeNull());
    expect(result.current?.transcripts).toEqual([]);
  });

  it('keeps the state it built when a request that failed is tried again', async () => {
    mockCourseBlock();
    // A failing request that takes a little while, as a real one does.
    axiosMock.onGet(urls.blockStudioView({ studioEndpointUrl, blockId })).reply(
      () =>
        new Promise((resolve) => {
          setTimeout(() => resolve([500]), 50);
        }),
    );
    const seen: (object | null)[] = [];
    const { result } = renderHook(
      () => {
        const state = useInitialVideoState({});
        seen.push(state);
        return state;
      },
      { wrapper: makeEditorWrapper(courseOptions) },
    );
    await waitFor(() => expect(result.current).not.toBeNull());
    const built = result.current;
    seen.length = 0;

    // The studio view loads once per editor (see "Caching" in `apiHooks.ts`), but if it ever were fetched again, the
    // failed query would go back to loading.
    act(() => {
      void queryClient.refetchQueries(); // eslint-disable-line no-void
    });
    const studioViewRequests = () => (
      axiosMock.history.get.filter((r) => r.url === urls.blockStudioView({ studioEndpointUrl, blockId }))
    );
    await waitFor(() => expect(studioViewRequests().length).toBeGreaterThan(1));
    expect(seen.every((state) => state === built)).toBe(true);
  });

  it('does not ask again for a studio view that failed when the window gets the focus back', async () => {
    mockCourseBlock();
    axiosMock.onGet(urls.blockStudioView({ studioEndpointUrl, blockId })).reply(500);
    const { result } = renderHook(
      () => useInitialVideoState({}),
      { wrapper: makeEditorWrapper(courseOptions) },
    );
    await waitFor(() => expect(result.current).not.toBeNull());

    act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    focusManager.setFocused(undefined);

    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });
    expect(axiosMock.history.get.filter((r) => r.url === urls.blockStudioView({ studioEndpointUrl, blockId })))
      .toHaveLength(1);
  });

  it('waits for the course videos when a video was picked, and uses it', async () => {
    mockCourseBlock();
    axiosMock.onGet(urls.courseVideos({ studioEndpointUrl, learningContextId: courseId })).reply(200, {
      videos: [{ edx_video_id: 'picked', course_video_image_url: 'http://picked.png', transcripts: [] }],
    });
    const { result } = renderHook(
      () => useInitialVideoState({ selectedVideoId: 'picked' }),
      { wrapper: makeEditorWrapper(courseOptions) },
    );
    await waitFor(() => expect(result.current).not.toBeNull());
    expect(result.current).toMatchObject({ videoId: 'picked', thumbnail: 'http://picked.png' });
  });

  it('builds an empty state at once when creating a library block', async () => {
    const { result } = renderHook(
      () => useInitialVideoState({}),
      { wrapper: makeEditorWrapper({ learningContextId: libraryId, blockId: '', blockType: 'video' }) },
    );
    await waitFor(() => expect(result.current).not.toBeNull());
    expect(result.current).toMatchObject({ videoId: '', videoSource: '', transcripts: [] });
    expect(axiosMock.history.get).toHaveLength(0);
  });
});

describe('useCourseLicense', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  it('parses the course license', async () => {
    axiosMock.onGet(urls.courseDetailsUrl({ studioEndpointUrl, learningContextId: courseId }))
      .reply(200, { license: 'creative-commons: ver=4.0 BY SA' });
    const { result } = renderHook(() => useCourseLicense(), { wrapper: makeEditorWrapper(courseOptions) });
    expect(result.current.courseLicenseType).toBeNull();
    await waitFor(() => expect(result.current.courseLicenseType).toEqual('creative-commons'));
    expect(result.current.courseLicenseDetails).toMatchObject({ attribution: true, shareAlike: true });
  });
});
