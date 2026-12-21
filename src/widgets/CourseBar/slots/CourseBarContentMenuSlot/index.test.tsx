import { WidgetOperationTypes } from '@openedx/frontend-base';

import { useContentMenuItems } from '@src/widgets/CourseBar/hooks';
import { addSlotOperations, initializeMocks, render, screen, userEvent } from '@src/testUtils';

import CourseBarContentMenuSlot, { courseBarContentMenuSlotId } from '.';

jest.mock('@src/widgets/CourseBar/hooks', () => ({ useContentMenuItems: jest.fn() }));

describe('CourseBarContentMenuSlot', () => {
  const props = { courseId: 'course-v1:edX+DemoX+Demo_Course' };

  beforeEach(() => {
    initializeMocks();
    jest.mocked(useContentMenuItems).mockReturnValue([{ href: '/course/x', title: 'Outline' }]);
  });

  it('renders the Content menu, with the built-in items for the course', async () => {
    render(<CourseBarContentMenuSlot {...props} />);

    expect(useContentMenuItems).toHaveBeenCalledWith(props.courseId);
    const toggle = screen.getByRole('button', { name: 'Content' });
    expect(toggle).toHaveAttribute('id', 'context-bar-content-menu');
    await userEvent.click(toggle);
    expect(screen.getByRole('link', { name: 'Outline' })).toHaveAttribute('href', '/course/x');
  });

  it('renders nothing without items', () => {
    jest.mocked(useContentMenuItems).mockReturnValue([]);
    render(<CourseBarContentMenuSlot {...props} />);

    expect(screen.queryByRole('button', { name: 'Content' })).toBeNull();
  });

  it('passes its props to a widget that replaces the default content', async () => {
    const Widget = jest.fn<null, [object]>(() => null);
    addSlotOperations([{
      slotId: courseBarContentMenuSlotId,
      id: 'org.example.widget',
      op: WidgetOperationTypes.REPLACE,
      relatedId: 'defaultContent',
      component: Widget,
    }]);

    render(<CourseBarContentMenuSlot {...props} />);
    await userEvent.click(screen.getByRole('button', { name: 'Content' }));

    expect(screen.queryByRole('link', { name: 'Outline' })).toBeNull();
    expect(Widget.mock.calls[0][0]).toEqual(props);
  });
});
