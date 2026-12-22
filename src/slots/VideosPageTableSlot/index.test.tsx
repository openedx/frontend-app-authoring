import { WidgetOperationTypes } from '@openedx/frontend-base';

import { addSlotOperations, initializeMocks, render, screen } from '@src/testUtils';

import VideosPageTableSlot, { videosPageTableSlotId } from '.';

jest.mock('@src/files-and-videos/videos-page/CourseVideosTable', () => ({
  CourseVideosTable: () => 'Course videos table',
}));

describe('VideosPageTableSlot', () => {
  const courseId = 'course-v1:edX+DemoX+Demo_Course';

  beforeEach(() => {
    initializeMocks();
  });

  it('renders the videos table by default', () => {
    render(<VideosPageTableSlot courseId={courseId} />);

    expect(screen.getByText('Course videos table')).toBeInTheDocument();
  });

  it('passes its props to a widget that replaces the default content', () => {
    const Widget = jest.fn<null, [object]>(() => null);
    addSlotOperations([{
      slotId: videosPageTableSlotId,
      id: 'org.example.widget',
      op: WidgetOperationTypes.REPLACE,
      relatedId: 'defaultContent',
      component: Widget,
    }]);

    render(<VideosPageTableSlot courseId={courseId} />);

    expect(screen.queryByText('Course videos table')).not.toBeInTheDocument();
    expect(Widget.mock.calls[0][0]).toEqual({ courseId });
  });
});
