import React from 'react';
import {
  fireEvent,
  initializeMocks,
  screen,
  waitFor,
} from '@src/testUtils';
import type { VideoState } from '@src/editors/containers/VideoEditor/data/videoState';
import { renderWithVideoEditor } from '@src/editors/containers/VideoEditor/videoEditorTestRender';
import VideoSourceWidget from '.';

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];

const renderWidget = (videoState: Partial<VideoState> = {}) => {
  const stateRef = { current: null } as React.MutableRefObject<VideoState | null>;
  renderWithVideoEditor(<VideoSourceWidget />, { videoState, stateRef });
  return stateRef;
};

describe('VideoSourceWidget', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  it('renders all main fields and labels', () => {
    renderWidget({ videoId: 'vid', videoSource: 'http://a.mp4', fallbackVideos: [] });
    expect(screen.getByText('Video source')).toBeInTheDocument();
    expect(screen.getByLabelText('Video ID')).toHaveValue('vid');
    expect(screen.getByLabelText('Video URL')).toHaveValue('http://a.mp4');
    expect(screen.getByText('Allow video downloads')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add/i })).toBeInTheDocument();
  });

  it('saves a changed video id on blur, warning about the other fields', () => {
    const stateRef = renderWidget({ videoId: 'vid', fallbackVideos: [] });
    const input = screen.getByLabelText('Video ID');
    fireEvent.change(input, { target: { value: 'other' } });
    expect(stateRef.current?.videoId).toEqual('vid');
    fireEvent.blur(input);
    expect(stateRef.current?.videoId).toEqual('other');
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('does not warn when the video id is cleared', () => {
    const stateRef = renderWidget({ videoId: 'vid', fallbackVideos: [] });
    const input = screen.getByLabelText('Video ID');
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.blur(input);
    expect(stateRef.current?.videoId).toEqual('');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('saves a changed video url on blur', () => {
    const stateRef = renderWidget({ videoSource: 'http://a.mp4', fallbackVideos: [] });
    const input = screen.getByLabelText('Video URL');
    fireEvent.change(input, { target: { value: 'http://b.mp4' } });
    fireEvent.blur(input);
    expect(stateRef.current?.videoSource).toEqual('http://b.mp4');
    expect(axiosMock.history.get).toHaveLength(0);
  });

  it('checks whether the transcript of a YouTube url can be imported', async () => {
    axiosMock.onGet(/\/transcripts\/check/).reply(200, { command: 'import' });
    const stateRef = renderWidget({ videoId: 'vid', videoSource: '', fallbackVideos: [] });
    const input = screen.getByLabelText('Video URL');
    fireEvent.change(input, { target: { value: 'https://youtu.be/yOuTuBEiD' } });
    fireEvent.blur(input);
    await waitFor(() => expect(stateRef.current?.allowTranscriptImport).toBe(true));
    expect(decodeURIComponent(axiosMock.history.get[0].url!)).toContain('"video":"vid"');
  });

  it('edits, adds and deletes fallback videos', () => {
    const stateRef = renderWidget({ fallbackVideos: ['url1', 'url2'] });
    expect(screen.getAllByLabelText('Video URL')).toHaveLength(3); // 1 main + 2 fallback
    const fallback = screen.getAllByLabelText('Video URL')[1];
    fireEvent.change(fallback, { target: { value: 'url3' } });
    fireEvent.blur(fallback, { target: { value: 'url3' } });
    expect(stateRef.current?.fallbackVideos).toEqual(['url3', 'url2']);
    fireEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
    expect(stateRef.current?.fallbackVideos).toEqual(['url2']);
    fireEvent.click(screen.getByRole('button', { name: /add a video url/i }));
    expect(stateRef.current?.fallbackVideos).toEqual(['url2', '']);
  });

  it('sets whether the video can be downloaded', () => {
    const stateRef = renderWidget({ allowVideoDownloads: false, fallbackVideos: [] });
    fireEvent.click(screen.getByLabelText('Allow video downloads'));
    expect(stateRef.current?.allowVideoDownloads).toBe(true);
  });
});
