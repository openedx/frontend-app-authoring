import {
  fireEvent,
  initializeMocks,
  screen,
  waitFor,
} from '@src/testUtils';
import { editorRender } from '@src/editors/editorTestRender';
import { PendingImagesProvider } from '@src/editors/sharedComponents/ImageUploadModal/PendingImagesContext';
import VideoEditor from '.';
import * as urls from '@src/editors/data/services/cms/urls';

const courseId = 'course-v1:Org+TS100+24';
const blockId = 'block-v1:Org+TS100+24+type@video+block@123';
const unitId = 'block-v1:Org+TS100+24+type@vertical+block@unit';

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];

const block = {
  display_name: 'My video',
  data: '',
  metadata: {
    display_name: 'My video',
    edx_video_id: '',
    html5_sources: ['http://video.mp4'],
    start_time: '00:00:00',
    end_time: '00:00:00',
  },
};

const mockBlockEndpoints = () => {
  axiosMock.onGet(urls.block({ blockId })).reply(200, block);
  axiosMock.onGet(urls.blockAncestor({ blockId })).reply(200, {
    ancestors: [{
      id: unitId,
      display_name: 'Unit',
      category: 'vertical',
      has_children: true,
    }],
  });
  axiosMock.onGet(urls.blockStudioView({ blockId })).reply(200, { html: '' });
  axiosMock.onGet(urls.courseDetailsUrl({ learningContextId: courseId })).reply(200, {});
  axiosMock.onGet(urls.courseVideos({ learningContextId: courseId })).reply(200, {
    videos: [{
      edx_video_id: 'picked-id',
      client_video_id: 'picked.mp4',
      course_video_image_url: 'http://picked.png',
      created: '2024-01-01T00:00:00Z',
      duration: 10,
      status: 'Ready',
      status_nontranslated: 'Ready',
      transcripts: [],
    }],
  });
  axiosMock.onGet(urls.videoFeatures()).reply(200, {
    allowThumbnailUpload: true,
    videoSharingEnabled: false,
  });
};

const renderEditor = (path = '/') => {
  const onSave = jest.fn();
  editorRender(
    <PendingImagesProvider>
      <VideoEditor onCancel={jest.fn()} onSave={onSave} />
    </PendingImagesProvider>,
    {
      learningContextId: courseId,
      blockId,
      blockType: 'video',
      routerProps: { initialEntries: [path] },
    },
  );
  return { onSave };
};

describe('VideoEditor', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
    window.scrollTo = jest.fn();
  });

  it('shows a spinner until the video data has loaded, then the settings seeded from the block', async () => {
    mockBlockEndpoints();
    // Hold the studio view back, so the spinner shows
    let releaseStudioView: () => void = () => {};
    axiosMock.onGet(urls.blockStudioView({ blockId })).reply(() =>
      new Promise((resolve) => {
        releaseStudioView = () => resolve([200, { html: '' }]);
      })
    );
    renderEditor();
    expect(await screen.findByText('loading')).toBeInTheDocument();
    expect(screen.queryByLabelText('Video URL')).not.toBeInTheDocument();
    releaseStudioView();
    expect(await screen.findByDisplayValue('http://video.mp4')).toBeInTheDocument();
    // The preview shows the block title
    expect(screen.getByRole('heading', { level: 4, name: 'My video' })).toBeInTheDocument();
  });

  it('saves the settings as edited, including an edit still in focus when Save is clicked', async () => {
    mockBlockEndpoints();
    axiosMock.onPost(urls.block({ blockId })).reply(200, { id: blockId });
    const { onSave } = renderEditor();
    const urlInput = await screen.findByDisplayValue('http://video.mp4');
    fireEvent.change(urlInput, { target: { value: 'http://other.mp4' } });
    // The field commits on blur; EditorContainer blurs the focused field before reading the content
    urlInput.focus();
    fireEvent.click(screen.getByRole('button', { name: 'Save changes and return to learning context' }));
    await waitFor(() => expect(axiosMock.history.post).toHaveLength(1));
    const body = JSON.parse(axiosMock.history.post[0].data);
    expect(body.metadata.html5_sources).toEqual(['http://other.mp4']);
    await waitFor(() => expect(onSave).toHaveBeenCalledWith({ id: blockId }));
  });

  it('seeds the settings from a video picked in the gallery', async () => {
    mockBlockEndpoints();
    renderEditor('/?selectedVideoId=picked-id');
    expect(await screen.findByDisplayValue('picked-id')).toBeInTheDocument();
  });
});
