import { WidgetOperationTypes } from '@openedx/frontend-base';

import { addSlotOperations, initializeMocks, render } from '@src/testUtils';

import AdditionalCourseContentPluginSlot, { additionalCourseContentPluginSlotId } from '.';

describe('AdditionalCourseContentPluginSlot', () => {
  const courseId = 'course-v1:edX+DemoX+Demo_Course';

  beforeEach(() => {
    initializeMocks();
  });

  it('renders nothing by default', () => {
    const { container } = render(<AdditionalCourseContentPluginSlot courseId={courseId} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('passes its props to an appended widget', () => {
    const Widget = jest.fn<null, [object]>(() => null);
    addSlotOperations([{
      slotId: additionalCourseContentPluginSlotId,
      id: 'org.example.widget',
      op: WidgetOperationTypes.APPEND,
      component: Widget,
    }]);

    render(<AdditionalCourseContentPluginSlot courseId={courseId} />);

    expect(Widget.mock.calls[0][0]).toEqual({ courseId });
  });
});
