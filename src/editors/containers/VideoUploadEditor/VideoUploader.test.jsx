import React from 'react';
import {
  act,
  fireEvent,
  initializeMocks,
  screen,
  waitFor,
} from '@src/testUtils';
import { editorRender } from '@src/editors/editorTestRender';
import * as urls from '@src/editors/data/services/cms/urls';
import { VideoUploader } from './VideoUploader';

const learningContextId = 'course-v1:Org+TS100+24';
const blockId = 'block-v1:Org+TS100+24+type@video+block@123';
const studioEndpointUrl = 'http://studio.test';
const videosUrl = urls.courseVideos({ studioEndpointUrl, learningContextId });

let axiosMock;

const renderComponent = (props = {}) =>
  editorRender(<VideoUploader setLoading={jest.fn()} {...props} />, {
    learningContextId,
    blockId,
    blockType: 'video_upload',
    studioEndpointUrl,
  });

const dropFile = async () => {
  const dropzone = screen.getByTestId('dropzone-container');
  const file = new File(['file'], 'video.mp4', { type: 'video/mp4' });
  Object.defineProperty(dropzone, 'files', { value: [file] });
  await act(async () => fireEvent.drop(dropzone));
};

describe('VideoUploader', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  it('renders as expected with default behavior', () => {
    renderComponent();
    expect(screen.getByPlaceholderText('Paste your video ID or URL')).toBeInTheDocument();
    expect(screen.getByText('Drag and drop video here or click to upload')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit' })).toBeInTheDocument();
  });

  it('calls onUpload with an entered URL', () => {
    const onUpload = jest.fn();
    renderComponent({ onUpload });
    fireEvent.change(screen.getByPlaceholderText('Paste your video ID or URL'), {
      target: { value: 'https://example.com/video.mp4' },
    });
    fireEvent.click(screen.getByRole('button', { name: /submit/i }));
    expect(onUpload).toHaveBeenCalledWith('https://example.com/video.mp4', learningContextId, blockId);
  });

  it('ignores an empty URL', () => {
    const onUpload = jest.fn();
    renderComponent({ onUpload });
    fireEvent.click(screen.getByRole('button', { name: /submit/i }));
    expect(onUpload).not.toHaveBeenCalled();
  });

  it('uploads a dropped file and calls onUpload with its video id', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true });
    axiosMock.onPost(videosUrl).reply(200, {
      files: [{ file_name: 'video.mp4', edx_video_id: 'vid', upload_url: 'http://upload/video' }],
    });
    const onUpload = jest.fn();
    const setLoading = jest.fn();
    renderComponent({ onUpload, setLoading });
    await dropFile();
    await waitFor(() => expect(onUpload).toHaveBeenCalledWith('vid', learningContextId, blockId));
    expect(setLoading).toHaveBeenCalledWith(true);
  });

  it('reports a failure to register the upload', async () => {
    axiosMock.onPost(videosUrl).reply(500);
    const onUploadError = jest.fn();
    renderComponent({ onUploadError });
    await dropFile();
    await waitFor(() => expect(onUploadError).toHaveBeenLastCalledWith(true));
  });
});
