import { WidgetOperationTypes } from '@openedx/frontend-base';

import { initializeMocks, render, screen } from '@src/testUtils';
// The modules the app loads lazily, loaded up front so the widgets render without waiting on them.
import './editor';
import './gallery';
import type { XBlockEditorSlotProps } from '@src/slots/XBlockEditorSlot/types';

import app, { videoEditorAppId, videoEditorWidgetId, videoGalleryWidgetId } from './app';

// The editor and the gallery stand in for themselves, and show the props they get.
jest.mock('./editor', () => ({
  __esModule: true,
  default: (props: object) => <p>Video editor: {Object.keys(props).sort().join(', ')}</p>,
}));
jest.mock('./gallery', () => ({
  __esModule: true,
  default: (props: object) => <p>Video gallery: {Object.keys(props).sort().join(', ')}</p>,
}));

const slotProps: XBlockEditorSlotProps = {
  blockType: 'video',
  blockId: '',
  learningContextId: 'course-v1:Org+TS100+24',
  onCancel: jest.fn(),
  onSave: jest.fn(),
  extraProps: {},
};

const widget = (id: string) => {
  const operation = (app.slots as { id: string; component: React.ComponentType<XBlockEditorSlotProps>; }[])
    .find((slot) => slot.id === id);
  return operation!.component;
};

describe('the Video editor app', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('adds its widgets to the editor slot: the editor for `video` blocks, the gallery for `video_gallery`', () => {
    expect(app.appId).toBe(videoEditorAppId);
    expect(videoEditorAppId).toBe('org.openedx.frontend.app.authoring.videoEditor');
    expect(videoEditorWidgetId).toBe('org.openedx.frontend.widget.authoring.videoEditor.v1');
    expect(videoGalleryWidgetId).toBe('org.openedx.frontend.widget.authoring.videoGallery.v1');
    expect(app.slots).toEqual([
      expect.objectContaining({
        slotId: 'org.openedx.frontend.slot.authoring.xblockEditor.v1',
        id: videoEditorWidgetId,
        role: 'org.openedx.frontend.role.authoring.xblockEditor.video',
        op: WidgetOperationTypes.APPEND,
      }),
      expect.objectContaining({
        slotId: 'org.openedx.frontend.slot.authoring.xblockEditor.v1',
        id: videoGalleryWidgetId,
        role: 'org.openedx.frontend.role.authoring.xblockEditor.video_gallery',
        op: WidgetOperationTypes.APPEND,
      }),
    ]);
    expect(app.provides).toBeUndefined();
  });

  it('loads the editor when it shows, with the slot\'s props', async () => {
    const Widget = widget(videoEditorWidgetId);

    render(<Widget {...slotProps} />);

    expect(await screen.findByText('Video editor: blockId, blockType, extraProps, learningContextId, onCancel, onSave'))
      .toBeInTheDocument();
  });

  it('loads the gallery when it shows, with the slot\'s props', async () => {
    const Widget = widget(videoGalleryWidgetId);

    render(<Widget {...slotProps} blockType="video_gallery" />);

    expect(
      await screen.findByText('Video gallery: blockId, blockType, extraProps, learningContextId, onCancel, onSave'),
    ).toBeInTheDocument();
  });
});
