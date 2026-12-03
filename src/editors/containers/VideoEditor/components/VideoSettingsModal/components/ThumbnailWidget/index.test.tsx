import 'jest-canvas-mock';
import React from 'react';
import {
  fireEvent,
  initializeMocks,
  screen,
  userEvent,
  waitFor,
} from '@src/testUtils';
import * as urls from '@src/editors/data/services/cms/urls';
import type { VideoState } from '@src/editors/containers/VideoEditor/data/videoState';
import {
  courseId,
  libraryId,
  renderWithVideoEditor,
  studioEndpointUrl,
} from '@src/editors/containers/VideoEditor/videoEditorTestRender';
import ThumbnailWidget from '.';

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];

const edxVideoId = '11111111-2222-3333-4444-555555555555';
const thumbnailAlt = 'Image used as thumbnail for video';
const thumbnailUploadUrl = urls.thumbnailUpload({
  studioEndpointUrl,
  learningContextId: courseId,
  videoId: edxVideoId,
});

const mockVideoFeatures = (allowThumbnailUpload: boolean) => {
  axiosMock.onGet(urls.videoFeatures({ studioEndpointUrl })).reply(200, {
    allowThumbnailUpload,
    videoSharingEnabled: false,
  });
};

const renderWidget = (videoState: Partial<VideoState>, options: { learningContextId?: string; } = {}) => {
  const stateRef = { current: null } as React.MutableRefObject<VideoState | null>;
  const result = renderWithVideoEditor(<ThumbnailWidget />, { videoState, stateRef, ...options });
  return { ...result, stateRef };
};

describe('ThumbnailWidget', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  it('is not shown for a video that is not an edX video', () => {
    mockVideoFeatures(true);
    renderWidget({ videoId: 'not-a-uuid', thumbnail: 'http://thumb.png' });
    expect(screen.queryByText('Thumbnail')).not.toBeInTheDocument();
  });

  it('is not shown for a library video', () => {
    mockVideoFeatures(true);
    renderWidget({ videoId: edxVideoId, thumbnail: 'http://thumb.png' }, { learningContextId: libraryId });
    expect(screen.queryByText('Thumbnail')).not.toBeInTheDocument();
  });

  it('says uploads are unavailable, and disables uploading, when the instance does not allow them', async () => {
    mockVideoFeatures(false);
    renderWidget({ videoId: edxVideoId, thumbnail: null });
    expect(await screen.findByText('Thumbnail')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Upload thumbnail' })).toBeDisabled();
    expect(screen.queryByRole('img', { name: thumbnailAlt })).not.toBeInTheDocument();
  });

  it('shows the thumbnail and deletes it', async () => {
    mockVideoFeatures(true);
    axiosMock.onPost(thumbnailUploadUrl).reply(200, { image_url: '/blank.png' });
    const { stateRef } = renderWidget({ videoId: edxVideoId, thumbnail: 'http://thumb.png' });
    const image = screen.getByRole('img', { name: thumbnailAlt });
    expect(image).toHaveAttribute('src', 'http://thumb.png');
    // The delete button (named only by its tooltip) shows once uploads are known to be allowed
    await waitFor(() => expect(image.parentElement!.querySelector('button')).toBeInTheDocument());
    fireEvent.click(image.parentElement!.querySelector('button')!);
    expect(stateRef.current?.thumbnail).toBeNull();
    await waitFor(() => expect(axiosMock.history.post).toHaveLength(1));
    expect(stateRef.current?.thumbnail).toBeNull();
  });

  it('shows a picked image and uploads it', async () => {
    mockVideoFeatures(true);
    axiosMock.onPost(thumbnailUploadUrl).reply(200, { image_url: '/uploaded.png' });
    const { container, stateRef } = renderWidget({ videoId: edxVideoId, thumbnail: null });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Upload thumbnail' })).toBeEnabled());
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    await userEvent.upload(input, new File(['x'.repeat(3000)], 'thumb.png', { type: 'image/png' }));
    // Once picked, the image is shown at once while it is read and uploaded
    const image = await screen.findByRole('img', { name: thumbnailAlt });
    await waitFor(() => expect(image.getAttribute('src')).toMatch(/^data:/));
    fireEvent.load(image);
    await waitFor(() => expect(stateRef.current?.thumbnail).toEqual(`${studioEndpointUrl}/uploaded.png`));
  });

  it('refuses images that are too small', async () => {
    mockVideoFeatures(true);
    const { container } = renderWidget({ videoId: edxVideoId, thumbnail: null });
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    await userEvent.upload(input, new File(['x'], 'thumb.png', { type: 'image/png' }));
    expect(await screen.findByText(/must be/i)).toBeInTheDocument();
    expect(axiosMock.history.post).toHaveLength(0);
  });
});
