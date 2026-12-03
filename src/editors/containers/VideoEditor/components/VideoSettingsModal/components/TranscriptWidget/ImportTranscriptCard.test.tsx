import React from 'react';
import {
  fireEvent,
  initializeMocks,
  screen,
  waitFor,
} from '@src/testUtils';
import type { VideoState } from '@src/editors/containers/VideoEditor/data/videoState';
import { renderWithVideoEditor } from '@src/editors/containers/VideoEditor/videoEditorTestRender';
import ImportTranscriptCard from './ImportTranscriptCard';

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];

describe('ImportTranscriptCard', () => {
  const mockSetOpen = jest.fn();

  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  it('renders header, message, and button', () => {
    renderWithVideoEditor(<ImportTranscriptCard setOpen={mockSetOpen} />);
    expect(screen.getByText('Import transcript from YouTube?')).toBeInTheDocument();
    expect(screen.getByText('We found transcript for this video on YouTube. Would you like to import it now?'))
      .toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Import Transcript' })).toBeInTheDocument();
  });

  it('calls setOpen(false) when close IconButton is clicked', () => {
    const { container } = renderWithVideoEditor(<ImportTranscriptCard setOpen={mockSetOpen} />);
    const closeButton = container.querySelector('.btn-icon-primary');
    expect(closeButton).toBeInTheDocument();
    fireEvent.click(closeButton!);
    expect(mockSetOpen).toHaveBeenCalledWith(false);
  });

  it('imports the transcript when the import button is clicked', async () => {
    axiosMock.onGet(/\/transcripts\/check/).reply(200, { command: 'import' });
    axiosMock.onGet(/\/transcripts\/replace/).reply(200, { edx_video_id: 'vid' });
    const stateRef = { current: null } as React.MutableRefObject<VideoState | null>;
    renderWithVideoEditor(<ImportTranscriptCard setOpen={mockSetOpen} />, {
      videoState: { videoId: 'vid', videoSource: 'https://youtu.be/yOuTuBEiD' },
      stateRef,
    });
    fireEvent.click(screen.getByRole('button', { name: 'Import Transcript' }));
    await waitFor(() => expect(stateRef.current?.transcripts).toEqual(['en']));
  });
});
