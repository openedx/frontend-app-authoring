import { WidgetOperationTypes } from '@openedx/frontend-base';

import type { CourseAppSettingsSlotProps } from '@src/slots/CourseAppSettingsSlot/types';
import { initializeMocks, render, screen } from '@src/testUtils';
// The module the app loads lazily, loaded up front so the widget renders without waiting on it.
import './settings/Settings';

import app, { datesCourseAppId, datesCourseAppWidgetId } from './app';

// The settings stand in for themselves, and show the props they get.
jest.mock('./settings/Settings', () => ({
  __esModule: true,
  default: (props: object) => <p>Dates settings: {Object.keys(props).sort().join(', ')}</p>,
}));

describe('the Dates course app', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('adds its settings to the course app settings slot, for the `dates` course app', () => {
    expect(app.appId).toBe(datesCourseAppId);
    expect(datesCourseAppId).toBe('org.openedx.frontend.app.authoring.datesCourseApp');
    expect(datesCourseAppWidgetId).toBe('org.openedx.frontend.widget.authoring.datesCourseAppSettings.v1');
    expect(app.slots).toEqual([expect.objectContaining({
      slotId: 'org.openedx.frontend.slot.authoring.courseAppSettings.v1',
      id: datesCourseAppWidgetId,
      role: 'org.openedx.frontend.role.authoring.courseAppSettings.dates',
      op: WidgetOperationTypes.APPEND,
    })]);
    expect(app.provides).toBeUndefined();
  });

  it('loads the settings when they show, with the slot\'s props', async () => {
    const [{ component: Widget }] = app.slots as { component: React.ComponentType<CourseAppSettingsSlotProps>; }[];

    render(<Widget courseAppId="dates" courseId="course-v1:Org+TS100+24" onClose={jest.fn()} />);

    expect(await screen.findByText('Dates settings: courseAppId, courseId, onClose')).toBeInTheDocument();
  });
});
