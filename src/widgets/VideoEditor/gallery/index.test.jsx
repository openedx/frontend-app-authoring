import React from 'react';
import {
  act,
  addTestApp,
  fireEvent,
  initializeMocks,
  screen,
  waitFor,
} from '@src/testUtils';
import * as reactRouterDom from 'react-router-dom';
import { editorRender } from '@src/editors/editorTestRender';
import * as urls from '@src/editors/data/services/cms/urls';
import { xblockEditorApp } from '@src/editors/xblockEditorApp';

import VideoGallery from './index';

/** A stand-in for the upload step, the widget for `video_upload`. It calls the callbacks the gallery passes it. */
// eslint-disable-next-line react/prop-types
const FakeUploadEditor = ({ extraProps }) => (
  <div>
    <button type="button" onClick={() => extraProps.onUpload('http://test.video/url.mp4')}>Fake upload</button>
    <button type="button" onClick={() => extraProps.onUploadError(true)}>Fake upload error</button>
  </div>
);

const addUploadEditor = () =>
  addTestApp(xblockEditorApp({
    appId: 'org.example.app.uploadEditor',
    widgetId: 'org.example.widget.uploadEditor',
    blockType: 'video_upload',
    load: async () => ({ default: FakeUploadEditor }),
  }));

const courseId = 'course-v1:test+test+test';
const blockId = 'block-v1:test+test+test+type@video+block@some-block-id';

let axiosMock;
const videosUrl = urls.courseVideos({ learningContextId: courseId });

const initialVideos = [
  {
    edx_video_id: 'id_1',
    client_video_id: 'client_id_1',
    course_video_image_url: 'course_video_image_url_1',
    created: '2022-09-07T04:56:58.726Z',
    status: 'Uploading',
    status_nontranslated: 'Uploading',
    duration: 3,
    transcripts: [],
  },
  {
    edx_video_id: 'id_2',
    client_video_id: 'client_id_2',
    course_video_image_url: 'course_video_image_url_2',
    created: '2022-11-07T04:56:58.726Z',
    status: 'In Progress',
    status_nontranslated: 'In Progress',
    duration: 2,
    transcripts: [],
  },
  {
    edx_video_id: 'id_3',
    client_video_id: 'client_id_3',
    course_video_image_url: 'course_video_image_url_3',
    created: '2022-01-07T04:56:58.726Z',
    status: 'Ready',
    status_nontranslated: 'Ready',
    duration: 4,
    transcripts: [],
  },
];
const failedVideo = {
  edx_video_id: 'id_4',
  client_video_id: 'client_id_4',
  course_video_image_url: 'course_video_image_url_4',
  created: '2022-01-07T04:56:58.726Z',
  status: 'Failed',
  status_nontranslated: 'Failed',
  duration: 4,
  transcripts: [],
};

const renderComponent = () =>
  editorRender(<VideoGallery />, {
    learningContextId: courseId,
    blockId,
    blockType: 'video',
  });

describe('VideoGallery', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
    axiosMock.onGet(videosUrl).reply(200, { videos: initialVideos });
  });

  it('displays a list of videos', async () => {
    renderComponent();
    for (const video of initialVideos) {
      // eslint-disable-next-line no-await-in-loop
      expect(await screen.findByText(video.client_video_id)).toBeInTheDocument();
    }
  });

  it('renders video upload modal when there are no videos', async () => {
    addUploadEditor();
    axiosMock.onGet(videosUrl).reply(200, { videos: [] });
    renderComponent();
    expect(await screen.findByRole('heading', { name: /upload or embed a new video/i })).toBeInTheDocument();
  });

  it('shows an error when the videos fail to load', async () => {
    axiosMock.onGet(videosUrl).reply(500);
    renderComponent();
    expect(await screen.findByText('Failed to obtain course videos. Please try again.')).toBeInTheDocument();
  });

  it.each([
    [/newest/i, [2, 1, 3]],
    [/oldest/i, [3, 1, 2]],
    [/name A-Z/i, [1, 2, 3]],
    [/name Z-A/i, [3, 2, 1]],
    [/longest/i, [3, 1, 2]],
    [/shortest/i, [2, 1, 3]],
  ])('videos can be sorted %s', async (sortBy, order) => {
    renderComponent();
    await screen.findByText('client_id_1');
    fireEvent.click(screen.getByRole('button', { name: /By newest/i }));
    fireEvent.click(screen.getByRole('link', { name: sortBy }));
    const videoElements = screen.getAllByRole('button', { name: /client_id/ });
    order.forEach((clientIdSuffix, idx) => {
      expect(videoElements[idx]).toHaveTextContent(`client_id_${clientIdSuffix}`);
    });
  });

  it.each([
    ['Uploading', 1, [1]],
    ['In Progress', 1, [2]],
    ['Ready', 1, [3]],
    ['Failed', 1, [4]],
  ])('videos can be filtered by status %s', async (filterBy, length, items) => {
    axiosMock.onGet(videosUrl).reply(200, { videos: [...initialVideos, failedVideo] });
    renderComponent();
    await screen.findByText('client_id_4');
    act(() => {
      fireEvent.click(screen.getByTestId('dropdown-filter'));
    });
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: filterBy }));
    });
    const videoElements = await screen.findAllByRole('button', { name: /client_id/ });
    expect(videoElements).toHaveLength(length);
    items.forEach(clientIdx => (
      expect(screen.getByText(`client_id_${clientIdx}`)).toBeInTheDocument()
    ));
  });

  it('filters videos by search string', async () => {
    renderComponent();
    await screen.findByText('client_id_1');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'CLIENT_ID_2' } });
    expect(screen.queryByText('client_id_2')).toBeInTheDocument();
    expect(screen.queryByText('client_id_1')).not.toBeInTheDocument();
    expect(screen.queryByText('client_id_3')).not.toBeInTheDocument();
  });

  it('opens the video editor on a video the upload step gives it', async () => {
    const setSearchParams = jest.fn();
    jest.spyOn(reactRouterDom, 'useSearchParams').mockReturnValue([new URLSearchParams(), setSearchParams]);
    addUploadEditor();
    renderComponent();
    await screen.findByText('client_id_1');

    fireEvent.click(screen.getByRole('button', { name: /upload or embed a new video/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Fake upload' }));

    await waitFor(() =>
      expect(setSearchParams).toHaveBeenCalledWith({ selectedVideoUrl: 'http://test.video/url.mp4' })
    );
  });

  it('shows an error when the upload step says registering an upload failed', async () => {
    addUploadEditor();
    renderComponent();
    await screen.findByText('client_id_1');
    fireEvent.click(screen.getByRole('button', { name: /upload or embed a new video/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Fake upload error' }));
    expect(await screen.findByText('Failed to upload video. Please try again.')).toBeInTheDocument();
  });

  it('offers no upload when no app provides an editor for the upload step', async () => {
    axiosMock.onGet(videosUrl).reply(200, { videos: [] });
    renderComponent();
    // Loaded with no videos, which is when the gallery would open the upload step.
    expect(await screen.findByText('No results found.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /upload or embed a new video/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /upload or embed a new video/i })).not.toBeInTheDocument();
  });
});
