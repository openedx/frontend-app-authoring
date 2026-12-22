import { WidgetOperationTypes } from '@openedx/frontend-base';

import { initializeMocks, render, screen } from '@src/testUtils';
// The module the app loads lazily, loaded up front so the widget renders without waiting on it.
import './editor';
import type { XBlockEditorSlotProps } from '@src/slots/XBlockEditorSlot/types';

import app, { videoUploadEditorAppId, videoUploadEditorWidgetId } from './app';

// The editor stands in for itself, and shows the props it gets.
jest.mock('./editor', () => ({
  __esModule: true,
  default: (props: object) => <p>Video upload editor: {Object.keys(props).sort().join(', ')}</p>,
}));

describe('the Video upload editor app', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('adds its widget to the editor slot, for `video_upload` blocks', () => {
    expect(app.appId).toBe(videoUploadEditorAppId);
    expect(videoUploadEditorAppId).toBe('org.openedx.frontend.app.authoring.videoUploadEditor');
    expect(videoUploadEditorWidgetId).toBe('org.openedx.frontend.widget.authoring.videoUploadEditor.v1');
    expect(app.slots).toEqual([expect.objectContaining({
      slotId: 'org.openedx.frontend.slot.authoring.xblockEditor.v1',
      id: videoUploadEditorWidgetId,
      role: 'org.openedx.frontend.role.authoring.xblockEditor.video_upload',
      op: WidgetOperationTypes.APPEND,
    })]);
    expect(app.provides).toBeUndefined();
  });

  it('loads the editor when it shows, with the slot\'s props', async () => {
    const [{ component: Widget }] = app.slots as { component: React.ComponentType<XBlockEditorSlotProps>; }[];

    render(
      <Widget
        blockType="video_upload"
        blockId=""
        learningContextId="course-v1:Org+TS100+24"
        onCancel={jest.fn()}
        onSave={jest.fn()}
        extraProps={{}}
      />,
    );

    expect(
      await screen.findByText(
        'Video upload editor: blockId, blockType, extraProps, learningContextId, onCancel, onSave',
      ),
    ).toBeInTheDocument();
  });
});
