import { WidgetOperationTypes } from '@openedx/frontend-base';

import { useToolsMenuItems } from '@src/widgets/CourseBar/hooks';
import { addSlotOperations, initializeMocks, render, screen, userEvent } from '@src/testUtils';

import CourseBarToolsMenuSlot, { courseBarToolsMenuSlotId } from '.';

jest.mock('@src/widgets/CourseBar/hooks', () => ({ useToolsMenuItems: jest.fn() }));

describe('CourseBarToolsMenuSlot', () => {
  const props = { courseId: 'course-v1:edX+DemoX+Demo_Course' };

  beforeEach(() => {
    initializeMocks();
    jest.mocked(useToolsMenuItems).mockReturnValue([{ href: '/course/x', title: 'Outline' }]);
  });

  it('renders the Tools menu, with the built-in items for the course', async () => {
    render(<CourseBarToolsMenuSlot {...props} />);

    expect(useToolsMenuItems).toHaveBeenCalledWith(props.courseId);
    const toggle = screen.getByRole('button', { name: 'Tools' });
    expect(toggle).toHaveAttribute('id', 'context-bar-tools-menu');
    await userEvent.click(toggle);
    expect(screen.getByRole('link', { name: 'Outline' })).toHaveAttribute('href', '/course/x');
  });

  it('renders nothing without items', () => {
    jest.mocked(useToolsMenuItems).mockReturnValue([]);
    render(<CourseBarToolsMenuSlot {...props} />);

    expect(screen.queryByRole('button', { name: 'Tools' })).toBeNull();
  });

  it('passes its props to a widget that replaces the default content', async () => {
    const Widget = jest.fn<null, [object]>(() => null);
    addSlotOperations([{
      slotId: courseBarToolsMenuSlotId,
      id: 'org.example.widget',
      op: WidgetOperationTypes.REPLACE,
      relatedId: 'defaultContent',
      component: Widget,
    }]);

    render(<CourseBarToolsMenuSlot {...props} />);
    await userEvent.click(screen.getByRole('button', { name: 'Tools' }));

    expect(screen.queryByRole('link', { name: 'Outline' })).toBeNull();
    expect(Widget.mock.calls[0][0]).toEqual(props);
  });
});
