import { WidgetOperationTypes } from '@openedx/frontend-base';

import { addSlotOperations, initializeMocks, render, screen } from '@src/testUtils';

import FilesPageTableSlot, { filesPageTableSlotId } from '.';

jest.mock('@src/files-and-videos/files-page/CourseFilesTable', () => ({
  CourseFilesTable: () => 'Course files table',
}));

describe('FilesPageTableSlot', () => {
  const courseId = 'course-v1:edX+DemoX+Demo_Course';

  beforeEach(() => {
    initializeMocks();
  });

  it('renders the files table by default', () => {
    render(<FilesPageTableSlot courseId={courseId} />);

    expect(screen.getByText('Course files table')).toBeInTheDocument();
  });

  it('passes its props to a widget that replaces the default content', () => {
    const Widget = jest.fn<null, [object]>(() => null);
    addSlotOperations([{
      slotId: filesPageTableSlotId,
      id: 'org.example.widget',
      op: WidgetOperationTypes.REPLACE,
      relatedId: 'defaultContent',
      component: Widget,
    }]);

    render(<FilesPageTableSlot courseId={courseId} />);

    expect(screen.queryByText('Course files table')).not.toBeInTheDocument();
    expect(Widget.mock.calls[0][0]).toEqual({ courseId });
  });
});
