import { WidgetOperationTypes } from '@openedx/frontend-base';

import { addSlotOperations, initializeMocks, render, screen } from '@src/testUtils';

import ScheduleAndDetailsPageBannerSlot, { scheduleAndDetailsPageBannerSlotId } from '.';

describe('ScheduleAndDetailsPageBannerSlot', () => {
  const props = {
    courseId: 'course-v1:edX+DemoX+Demo_Course',
    show: true,
    onDismiss: jest.fn(),
    lmsLinkForAboutPage: 'https://lms.example.com/courses/course-v1:edX+DemoX+Demo_Course/about',
    courseDisplayName: 'Demo course',
    platformName: 'Open edX',
    isEditable: true,
  };

  beforeEach(() => {
    initializeMocks();
  });

  it('renders the banner with its message by default', () => {
    render(<ScheduleAndDetailsPageBannerSlot {...props}>Banner message</ScheduleAndDetailsPageBannerSlot>);

    expect(screen.getByText('Banner message')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });

  it('passes its props to a widget that replaces the default content', () => {
    const Widget = jest.fn<null, [object]>(() => null);
    addSlotOperations([{
      slotId: scheduleAndDetailsPageBannerSlotId,
      id: 'org.example.widget',
      op: WidgetOperationTypes.REPLACE,
      relatedId: 'defaultContent',
      component: Widget,
    }]);

    render(<ScheduleAndDetailsPageBannerSlot {...props}>Banner message</ScheduleAndDetailsPageBannerSlot>);

    expect(screen.queryByText('Banner message')).not.toBeInTheDocument();
    expect(Widget.mock.calls[0][0]).toEqual(props);
  });
});
