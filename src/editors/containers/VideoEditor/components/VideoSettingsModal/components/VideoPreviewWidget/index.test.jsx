import React from 'react';
import {
  initializeMocks,
  screen,
} from '@src/testUtils';
import * as urls from '@src/editors/data/services/cms/urls';
import {
  courseBlockId,
  libraryId,
  renderWithVideoEditor,
  studioEndpointUrl,
} from '@src/editors/containers/VideoEditor/videoEditorTestRender';

import VideoPreviewWidget from '.';

let axiosMock;

describe('VideoPreviewWidget', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  test('shows the block title and the thumbnail', async () => {
    axiosMock.onGet(urls.block({ studioEndpointUrl, blockId: courseBlockId }))
      .reply(200, { display_name: 'some title', data: '', metadata: {} });
    renderWithVideoEditor(<VideoPreviewWidget />, { videoState: { thumbnail: 'http://thumb.png' } });
    expect(await screen.findByText('some title')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Image used as thumbnail for video' }))
      .toHaveAttribute('src', 'http://thumb.png');
  });

  test('renders transcripts section in preview for courses', () => {
    renderWithVideoEditor(<VideoPreviewWidget />, { videoState: { videoSource: 'some-source', transcripts: [] } });
    expect(screen.getByText('No transcripts added')).toBeInTheDocument();
  });

  test('renders transcripts section in preview for libraries', () => {
    renderWithVideoEditor(<VideoPreviewWidget />, {
      learningContextId: libraryId,
      videoState: { transcripts: ['en'] },
    });
    expect(screen.getByText('English')).toBeInTheDocument();
  });

  test('renders hyperlink when videoSource is provided', () => {
    renderWithVideoEditor(<VideoPreviewWidget />, { videoState: { videoSource: 'https://example.com/video.mp4' } });
    const hyperlink = screen.getByRole('link');
    expect(hyperlink).toHaveAttribute('href', 'https://example.com/video.mp4');
    expect(hyperlink).toHaveAttribute('target', '_blank');
    expect(hyperlink).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByText('Other video')).toBeInTheDocument();
  });

  test('does not render hyperlink when videoSource is empty', () => {
    renderWithVideoEditor(<VideoPreviewWidget />, { videoState: { videoSource: '' } });
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  test('renders YouTube video type as hyperlink when videoSource is YouTube URL', () => {
    renderWithVideoEditor(<VideoPreviewWidget />, { videoState: { videoSource: 'https://youtu.be/dQw4w9WgXcQ' } });
    expect(screen.getByRole('link', { name: /YouTube video/ }))
      .toHaveAttribute('href', 'https://youtu.be/dQw4w9WgXcQ');
  });
});
