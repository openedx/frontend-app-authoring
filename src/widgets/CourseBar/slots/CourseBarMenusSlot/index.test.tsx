import { WidgetOperationTypes } from '@openedx/frontend-base';

import { addSlotOperations, initializeMocks, render, screen } from '@src/testUtils';

import CourseBarMenusSlot, { courseBarMenusSlotId } from '.';

describe('CourseBarMenusSlot', () => {
  const props = { courseId: 'course-v1:edX+DemoX+Demo_Course' };

  beforeEach(() => {
    initializeMocks();
  });

  it('renders nothing of its own: the course bar adds the menus', () => {
    const { container } = render(<CourseBarMenusSlot {...props} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('passes its props to the widgets added to it', () => {
    const Widget = jest.fn<JSX.Element, [object]>(() => <span>My menu</span>);
    addSlotOperations([{
      slotId: courseBarMenusSlotId,
      id: 'org.example.widget',
      op: WidgetOperationTypes.APPEND,
      component: Widget,
    }]);

    render(<CourseBarMenusSlot {...props} />);

    expect(screen.getByText('My menu')).toBeInTheDocument();
    expect(Widget.mock.calls[0][0]).toEqual(props);
  });
});
