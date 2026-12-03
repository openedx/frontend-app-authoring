import React from 'react';
import {
  act,
  fireEvent,
  initializeMocks,
  screen,
  waitFor,
} from '@src/testUtils';
import { sendTrackEvent } from '@edx/frontend-platform/analytics';
import * as urls from '@src/editors/data/services/cms/urls';
import type { VideoSharing, VideoState } from '@src/editors/containers/VideoEditor/data/videoState';
import {
  courseBlockId,
  courseId,
  libraryBlockId,
  libraryId,
  renderWithVideoEditor,
  studioEndpointUrl,
} from '@src/editors/containers/VideoEditor/videoEditorTestRender';
import { analyticsEvents } from './constants';
import SocialShareWidget from '.';

jest.mock('@edx/frontend-platform/analytics', () => ({
  ...jest.requireActual('@edx/frontend-platform/analytics'),
  sendTrackEvent: jest.fn(),
}));

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];

const checkboxName = 'This video is shareable to social media';
const settingLocationMessage = 'Change this setting on the course outline page.';

const mockBlock = (blockId: string, fields: Record<string, any>) => {
  axiosMock.onGet(urls.block({ studioEndpointUrl, blockId })).reply(200, {
    display_name: 'Video',
    data: '',
    metadata: {},
    ...fields,
  });
};

const mockVideoFeatures = (videoSharingEnabled: boolean) => {
  axiosMock.onGet(urls.videoFeatures({ studioEndpointUrl })).reply(200, {
    allowThumbnailUpload: false,
    videoSharingEnabled,
  });
};

const renderWidget = (allowVideoSharing: VideoSharing, options: { learningContextId?: string; } = {}) => {
  const stateRef = { current: null } as React.MutableRefObject<VideoState | null>;
  renderWithVideoEditor(<SocialShareWidget />, { videoState: { allowVideoSharing }, stateRef, ...options });
  return stateRef;
};

describe('SocialShareWidget', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  describe('when video sharing is not enabled', () => {
    const settle = async () => {
      await waitFor(() => expect(axiosMock.history.get.length).toBeGreaterThanOrEqual(2));
      await act(() => Promise.resolve());
    };

    it('shows nothing for a course video', async () => {
      mockBlock(courseBlockId, { video_sharing_enabled: false });
      mockVideoFeatures(true);
      renderWidget({ level: 'block', value: false });
      await settle();
      expect(screen.queryByText('Social Sharing')).not.toBeInTheDocument();
    });

    it('shows nothing for a library video', async () => {
      mockBlock(libraryBlockId, { video_sharing_enabled: true });
      mockVideoFeatures(false);
      renderWidget({ level: 'block', value: false }, { learningContextId: libraryId });
      await settle();
      expect(screen.queryByText('Social Sharing')).not.toBeInTheDocument();
    });
  });

  describe('when video sharing is enabled for the course', () => {
    beforeEach(() => {
      mockBlock(courseBlockId, { video_sharing_enabled: true, video_sharing_doc_url: 'http://docs/sharing' });
    });

    it('lets the author change the setting when the course leaves it to each video', async () => {
      renderWidget({ level: 'block', value: true });
      const checkbox = await screen.findByRole('checkbox', { name: checkboxName });
      expect(checkbox).toBeEnabled();
      expect(checkbox).toBeChecked();
      expect(screen.queryByText(settingLocationMessage)).not.toBeInTheDocument();
      expect(screen.getByRole('link', { name: /learn more/i })).toHaveAttribute('href', 'http://docs/sharing');
    });

    it('disables the setting when the course decides it', async () => {
      renderWidget({ level: 'course', value: false });
      const checkbox = await screen.findByRole('checkbox', { name: checkboxName });
      expect(checkbox).toBeDisabled();
      expect(screen.getByText(settingLocationMessage)).toBeInTheDocument();
    });

    it('shows whether sharing is on in the subtitle', async () => {
      renderWidget({ level: 'block', value: false });
      fireEvent.click(await screen.findByText('Social Sharing'));
      expect(screen.getByText('Disabled')).toBeInTheDocument();
    });

    it('updates the setting and tracks the change', async () => {
      const stateRef = renderWidget({ level: 'block', value: false });
      fireEvent.click(await screen.findByRole('checkbox', { name: checkboxName }));
      expect(stateRef.current?.allowVideoSharing).toEqual({ level: 'block', value: true });
      expect(sendTrackEvent).toHaveBeenCalledWith(analyticsEvents.socialSharingSettingChanged, {
        blockId: courseBlockId,
        blockType: 'video',
        learningContextId: courseId,
        value: true,
      });
    });
  });

  it('is shown for a library video when sharing is enabled for the instance', async () => {
    mockBlock(libraryBlockId, {});
    mockVideoFeatures(true);
    renderWidget({ level: 'block', value: true }, { learningContextId: libraryId });
    fireEvent.click(await screen.findByText('Social Sharing'));
    expect(screen.getByText('Enabled')).toBeInTheDocument();
  });
});
