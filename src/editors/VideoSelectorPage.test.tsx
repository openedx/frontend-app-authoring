import { WidgetOperationTypes } from '@openedx/frontend-base';

import { addTestApp, initializeMocks, render, screen } from '@src/testUtils';
import { addXBlockEditorApps } from '@src/slots/XBlockEditorSlot/testUtils';
// The gallery the video editor app loads lazily, loaded up front.
import '@src/widgets/VideoEditor/gallery';

import { useEditorContext } from './EditorContext';
import VideoSelectorPage from './VideoSelectorPage';

// The default content of the editor slot: the block's own editor, in an iframe.
jest.mock('./AdvancedEditor', () => ({
  __esModule: true,
  default: ({ usageKey, onCancel, onSave }: { usageKey: string; onCancel?: () => void; onSave?: () => void; }) => (
    <p>Advanced editor for {usageKey}, closes with {typeof onCancel}, saves with {typeof onSave}</p>
  ),
}));

const props = {
  blockId: 'block-v1:edX+DemoX+Demo_Course+type@video+block@030e35c4756a4ddc8d40b95fbbfff4d4',
  courseId: 'course-v1:edX+DemoX+Demo_Course',
};

/** A gallery from another app, for `video_gallery`, that shows the props it gets. */
const addGallery = () => {
  const Gallery = jest.fn((galleryProps: { blockType: string; onCancel?: () => void; onSave?: () => void; }) => {
    const { blockType } = useEditorContext();
    return <p>Gallery for {galleryProps.blockType}, in the context of a {blockType} block</p>;
  });
  const widgetId = 'org.example.widget.videoGallery';
  addTestApp({
    slots: [{
      slotId: 'org.openedx.frontend.slot.authoring.xblockEditor.v1',
      id: widgetId,
      role: 'org.openedx.frontend.role.authoring.xblockEditor.video_gallery',
      op: WidgetOperationTypes.APPEND,
      component: Gallery,
    }],
  });
  return Gallery;
};

describe('Video Selector Page', () => {
  beforeEach(() => {
    initializeMocks();
  });

  test('shows the video gallery', async () => {
    addXBlockEditorApps();

    render(<VideoSelectorPage {...props} />);

    expect(await screen.findByText('Add video to your course')).toBeInTheDocument();
  });

  test('shows the widget with the role for `video_gallery`, in the video block\'s editor context', () => {
    const Gallery = addGallery();
    const onCancel = jest.fn();
    const onSave = jest.fn();

    render(<VideoSelectorPage {...props} onCancel={onCancel} onSave={onSave} />);

    expect(screen.getByText('Gallery for video_gallery, in the context of a video block')).toBeInTheDocument();
    expect(Gallery.mock.calls[0][0]).toEqual({
      blockType: 'video_gallery',
      blockId: props.blockId,
      learningContextId: props.courseId,
      onCancel,
      onSave,
      extraProps: {},
    });
  });

  test('leaves the gallery without callbacks when it is given none, as on the standalone route', () => {
    const Gallery = addGallery();

    render(<VideoSelectorPage {...props} />);

    expect(Gallery.mock.calls[0][0].onCancel).toBeUndefined();
    expect(Gallery.mock.calls[0][0].onSave).toBeUndefined();
  });

  test('shows the block\'s own editor when no widget has the role for the gallery, with a way back', () => {
    render(<VideoSelectorPage {...props} />);

    expect(screen.getByText(`Advanced editor for ${props.blockId}, closes with function, saves with function`))
      .toBeInTheDocument();
  });
});
