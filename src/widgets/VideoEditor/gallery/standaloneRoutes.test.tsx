import { getSiteConfig, setSiteConfig } from '@openedx/frontend-base';

import app from '@src/app';
import routes from '@src/routes';
import * as urls from '@src/editors/data/services/cms/urls';
import { fireEvent, initializeMocks, renderRoutes, screen, waitFor } from '@src/testUtils';
// Modules the routes and the editor slot load lazily, imported up front.
import '@src/pages/CourseEditorPage';
import '@src/selectors/VideoSelectorContainer';
import '.';
import '../editor';
import '@src/widgets/VideoUploadEditor/editor';

/*
 * The video flows go from one standalone editor page to another, and carry what the author picked in the query string
 * (`?selectedVideoId=`, `?selectedVideoUrl=`). These tests use the real route tree, mounted at `/authoring` as in a
 * site. They check that the page reads the query string after a client-side navigation, not only after a full load.
 */

// Only the pages under test are real.
jest.mock('@src/Main', () => ({ __esModule: true, default: jest.requireActual('react-router-dom').Outlet }));
jest.mock('@src/pages/CourseLayout', () => ({
  __esModule: true,
  default: jest.requireActual('react-router-dom').Outlet,
}));
jest.mock('@src/CourseAuthoringContext', () => ({
  useCourseAuthoringContext: () => ({ courseId: jest.requireActual('react-router-dom').useParams().courseId }),
}));

const courseId = 'course-v1:Org+TS100+24';
const blockId = 'block-v1:Org+TS100+24+type@video+block@123';
const unitId = 'block-v1:Org+TS100+24+type@vertical+block@unit';
const coursePath = `/authoring/course/${courseId}`;

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];

const mockEndpoints = () => {
  axiosMock.onGet(urls.block({ blockId })).reply(200, {
    display_name: 'My video',
    data: '',
    metadata: {
      display_name: 'My video',
      edx_video_id: '',
      html5_sources: ['http://video.mp4'],
      start_time: '00:00:00',
      end_time: '00:00:00',
    },
  });
  axiosMock.onGet(urls.blockAncestor({ blockId })).reply(200, {
    ancestors: [{ id: unitId, display_name: 'Unit', category: 'vertical', has_children: true }],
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
  axiosMock.onGet(urls.videoFeatures()).reply(200, { allowThumbnailUpload: true, videoSharingEnabled: false });
};

describe('the standalone video editor pages', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
    // Authoring as a site sets it up: routes at `/authoring`, editors in the editor slot.
    setSiteConfig({ ...getSiteConfig(), apps: [app] });
    mockEndpoints();
    window.scrollTo = jest.fn();
  });

  it('opens the video editor on the video picked in the gallery', async () => {
    const { router } = renderRoutes(routes, `${coursePath}/editor/course-videos/${blockId}`);

    fireEvent.click(await screen.findByRole('button', { name: /picked\.mp4/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Select video' }));

    await waitFor(() => expect(router.state.location.pathname).toBe(`${coursePath}/editor/video/${blockId}`));
    expect(router.state.location.search).toBe('?selectedVideoId=picked-id');
    // The video editor seeds its form from the picked video.
    expect(await screen.findByDisplayValue('picked-id')).toBeInTheDocument();
  });

  it('opens the video editor on the video URL entered in the gallery\'s upload step', async () => {
    const { router } = renderRoutes(routes, `${coursePath}/editor/course-videos/${blockId}`);

    fireEvent.click(await screen.findByRole('button', { name: /upload or embed a new video/i }));
    fireEvent.change(await screen.findByPlaceholderText('Paste your video ID or URL'), {
      target: { value: 'http://other.mp4' },
    });
    fireEvent.click(screen.getByRole('button', { name: /submit/i }));

    // The gallery opens the video editor itself, on its own route, with the URL in the query string.
    expect(await screen.findByDisplayValue('http://other.mp4')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`${coursePath}/editor/course-videos/${blockId}`);
    expect(screen.queryByPlaceholderText('Paste your video ID or URL')).not.toBeInTheDocument();
  });

  it('opens the video editor on the video URL entered in the upload page', async () => {
    const { router } = renderRoutes(routes, `${coursePath}/editor/video_upload/${blockId}`);

    fireEvent.change(await screen.findByPlaceholderText('Paste your video ID or URL'), {
      target: { value: 'http://other.mp4' },
    });
    fireEvent.click(screen.getByRole('button', { name: /submit/i }));

    await waitFor(() => expect(router.state.location.pathname).toBe(`${coursePath}/editor/video/${blockId}`));
    expect(router.state.location.search).toBe('?selectedVideoUrl=http://other.mp4');
    // Both paths match the same route, so the page stays mounted and only its editor changes. The video editor's form
    // has the URL.
    expect(await screen.findByDisplayValue('http://other.mp4')).toBeInTheDocument();
    expect(screen.queryByPlaceholderText('Paste your video ID or URL')).not.toBeInTheDocument();
  });

  it('goes back from the video editor to the gallery, to replace the video', async () => {
    const { router } = renderRoutes(routes, `${coursePath}/editor/video/${blockId}`);

    fireEvent.click(await screen.findByRole('button', { name: /replace video/i }));

    await waitFor(() => expect(router.state.location.pathname).toBe(`${coursePath}/editor/course-videos/${blockId}`));
    expect(await screen.findByRole('button', { name: /picked\.mp4/ })).toBeInTheDocument();
  });
});
