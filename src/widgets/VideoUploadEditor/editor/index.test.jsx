import React from 'react';
import { fireEvent, initializeMocks, screen } from '@src/testUtils';
import { editorRender } from '@src/editors/editorTestRender';
import VideoUploadEditor from '.';

const renderComponent = (props = {}) =>
  editorRender(<VideoUploadEditor {...props} />, {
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

  it('calls onCancel, and does not go back, when it is the editor in the slot', () => {
    const onCancel = jest.fn();
    const oldHistoryBack = window.history.back;
    window.history.back = jest.fn();
    renderComponent({ onCancel });

    fireEvent.click(screen.getByRole('button', { name: /close/i }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(window.history.back).not.toHaveBeenCalled();

    window.history.back = oldHistoryBack;
  });

  it('calls the onClose of its extraProps over onCancel, as the video gallery gives it', () => {
    const onCancel = jest.fn();
    const onClose = jest.fn();
    renderComponent({ onCancel, extraProps: { onClose } });

    fireEvent.click(screen.getByRole('button', { name: /close/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('calls the onUpload of its extraProps with a URL entered, in place of opening the video editor', () => {
    const onUpload = jest.fn();
    renderComponent({ extraProps: { onUpload } });

    fireEvent.change(screen.getByPlaceholderText('Paste your video ID or URL'), {
      target: { value: 'http://test.video/url.mp4' },
    });
    fireEvent.click(screen.getByRole('button', { name: /submit/i }));
    expect(onUpload).toHaveBeenCalledWith(
      'http://test.video/url.mp4',
      'course-v1:Org+TS100+24',
      'block-v1:Org+TS100+24+type@video+block@123',
    );
  });
});
