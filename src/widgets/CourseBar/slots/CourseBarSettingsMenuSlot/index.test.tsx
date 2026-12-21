import { WidgetOperationTypes } from '@openedx/frontend-base';

import { useSettingMenuItems } from '@src/widgets/CourseBar/hooks';
import { addSlotOperations, initializeMocks, render, screen, userEvent } from '@src/testUtils';

import CourseBarSettingsMenuSlot, { courseBarSettingsMenuSlotId } from '.';

jest.mock('@src/widgets/CourseBar/hooks', () => ({ useSettingMenuItems: jest.fn() }));

describe('CourseBarSettingsMenuSlot', () => {
  const props = { courseId: 'course-v1:edX+DemoX+Demo_Course' };

  beforeEach(() => {
    initializeMocks();
    jest.mocked(useSettingMenuItems).mockReturnValue([{ href: '/course/x', title: 'Outline' }]);
  });

  it('renders the Settings menu, with the built-in items for the course', async () => {
    render(<CourseBarSettingsMenuSlot {...props} />);

    expect(useSettingMenuItems).toHaveBeenCalledWith(props.courseId);
    const toggle = screen.getByRole('button', { name: 'Settings' });
    expect(toggle).toHaveAttribute('id', 'context-bar-settings-menu');
    await userEvent.click(toggle);
    expect(screen.getByRole('link', { name: 'Outline' })).toHaveAttribute('href', '/course/x');
  });

  it('renders nothing without items', () => {
    jest.mocked(useSettingMenuItems).mockReturnValue([]);
    render(<CourseBarSettingsMenuSlot {...props} />);

    expect(screen.queryByRole('button', { name: 'Settings' })).toBeNull();
  });

  it('passes its props to a widget that replaces the default content', async () => {
    const Widget = jest.fn<null, [object]>(() => null);
    addSlotOperations([{
      slotId: courseBarSettingsMenuSlotId,
      id: 'org.example.widget',
      op: WidgetOperationTypes.REPLACE,
      relatedId: 'defaultContent',
      component: Widget,
    }]);

    render(<CourseBarSettingsMenuSlot {...props} />);
    await userEvent.click(screen.getByRole('button', { name: 'Settings' }));

    expect(screen.queryByRole('link', { name: 'Outline' })).toBeNull();
    expect(Widget.mock.calls[0][0]).toEqual(props);
  });
});
