import React from 'react';
import { initializeMocks, screen } from '@src/testUtils';
import VideoSelector from './VideoSelector';
import { editorRender } from './editorTestRender';

const renderSelector = () =>
  editorRender(<VideoSelector />, {
    learningContextId: 'course-v1:edX+DemoX+Demo_Course',
    blockId: 'block-v1:edX+DemoX+Demo_Course+type@html+block@030e35c4756a4ddc8d40b95fbbfff4d4',
    blockType: 'video',
    studioEndpointUrl: 'fakeurl.com',
  });

describe('VideoSelector', () => {
  beforeEach(() => {
    initializeMocks();
  });

  test('renders VideoGallery', () => {
    renderSelector();
    expect(screen.getByText('Add video to your course')).toBeInTheDocument();
  });
});
