import { WidgetOperationTypes } from '@openedx/frontend-base';

import type { CourseAppSettingsSlotProps } from '@src/slots/CourseAppSettingsSlot/types';
import { initializeMocks, render, screen } from '@src/testUtils';
// The module the app loads lazily, loaded up front so the widget renders without waiting on it.
import './settings/DiscussionsSettings';

import app, { discussionsCourseAppId, discussionsCourseAppWidgetId } from './app';

// The settings stand in for themselves, and show the props they get.
jest.mock('./settings/DiscussionsSettings', () => ({
  __esModule: true,
  default: (props: object) => <p>Discussions settings: {Object.keys(props).sort().join(', ')}</p>,
}));

describe('the Discussions course app', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('adds its settings to the course app settings slot, for the `discussion` course app', () => {
    expect(app.appId).toBe(discussionsCourseAppId);
    expect(discussionsCourseAppId).toBe('org.openedx.frontend.app.authoring.discussionsCourseApp');
    expect(discussionsCourseAppWidgetId).toBe(
      'org.openedx.frontend.widget.authoring.discussionsCourseAppSettings.v1',
    );
    expect(app.slots).toEqual([expect.objectContaining({
      slotId: 'org.openedx.frontend.slot.authoring.courseAppSettings.v1',
      id: discussionsCourseAppWidgetId,
      role: 'org.openedx.frontend.role.authoring.courseAppSettings.discussion',
      op: WidgetOperationTypes.APPEND,
    })]);
    expect(app.provides).toBeUndefined();
  });

  it('loads the settings when they show, with the slot\'s props', async () => {
    const [{ component: Widget }] = app.slots as { component: React.ComponentType<CourseAppSettingsSlotProps>; }[];

    render(<Widget courseAppId="discussion" courseId="course-v1:Org+TS100+24" onClose={jest.fn()} />);

    expect(await screen.findByText('Discussions settings: courseAppId, courseId, onClose')).toBeInTheDocument();
  });
});
