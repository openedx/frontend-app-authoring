import React from 'react';
import { fireEvent, initializeMocks, screen } from '@src/testUtils';
import { editorRender } from '@src/editors/editorTestRender';
import VideoUploadEditor from '.';

const renderComponent = () =>
  editorRender(<VideoUploadEditor />, {
    learningContextId: 'course-v1:Org+TS100+24',
    blockId: 'block-v1:Org+TS100+24+type@video+block@123',
    blockType: 'video_upload',
  });

describe('VideoUploadEditor', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('renders as expected with default behavior', () => {
    renderComponent();
    expect(screen.getByText('Drag and drop video here or click to upload')).toBeInTheDocument();
  });

  it('calls window.history.back when close button is clicked', () => {
    renderComponent();
    const closeButton = screen.getAllByRole('button', { name: /close/i });
    const oldHistoryBack = window.history.back;
    window.history.back = jest.fn();

    expect(closeButton).toHaveLength(1);
    expect(window.history.back).not.toHaveBeenCalled();
    closeButton.forEach((button) => fireEvent.click(button));
    expect(window.history.back).toHaveBeenCalled();

    window.history.back = oldHistoryBack;
  });
});
