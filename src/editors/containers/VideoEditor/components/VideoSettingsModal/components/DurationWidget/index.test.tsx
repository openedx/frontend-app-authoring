import React from 'react';
import {
  fireEvent,
  initializeMocks,
  screen,
} from '@src/testUtils';
import type { VideoState } from '@src/editors/containers/VideoEditor/data/videoState';
import { renderWithVideoEditor } from '@src/editors/containers/VideoEditor/videoEditorTestRender';
import DurationWidget from '.';

describe('DurationWidget', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('shows the start and stop times of the video', () => {
    renderWithVideoEditor(<DurationWidget />, {
      videoState: { duration: { startTime: 0, stopTime: 10000, total: 0 } },
    });
    expect(screen.getByText('Set a specific section of the video to play.')).toBeInTheDocument();
    expect(screen.getByText('Duration')).toBeInTheDocument();
    expect(screen.getByLabelText('Start time')).toHaveValue('00:00:00');
    expect(screen.getByLabelText('Stop time')).toHaveValue('00:00:10');
    expect(screen.getByText('Total: 00:00:10')).toBeInTheDocument();
  });

  it('saves an edited time on blur', () => {
    const stateRef = { current: null } as React.MutableRefObject<VideoState | null>;
    renderWithVideoEditor(<DurationWidget />, {
      videoState: { duration: { startTime: 0, stopTime: 0, total: 0 } },
      stateRef,
    });
    const startTime = screen.getByLabelText('Start time');
    fireEvent.change(startTime, { target: { value: '00:01:00' } });
    fireEvent.blur(startTime, { target: { value: '00:01:00' } });
    expect(stateRef.current?.duration.startTime).toEqual(60000);
    expect(startTime).toHaveValue('00:01:00');
  });
});
