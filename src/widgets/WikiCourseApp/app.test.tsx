import { WidgetOperationTypes } from '@openedx/frontend-base';

import type { CourseAppSettingsSlotProps } from '@src/slots/CourseAppSettingsSlot/types';
import { initializeMocks, render, screen } from '@src/testUtils';
// The module the app loads lazily, loaded up front so the widget renders without waiting on it.
import './settings/Settings';

import app, { wikiCourseAppId, wikiCourseAppWidgetId } from './app';

// The settings stand in for themselves, and show the props they get.
jest.mock('./settings/Settings', () => ({
  __esModule: true,
  default: (props: object) => <p>Wiki settings: {Object.keys(props).sort().join(', ')}</p>,
}));

describe('the Wiki course app', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('adds its settings to the course app settings slot, for the `wiki` course app', () => {
    expect(app.appId).toBe(wikiCourseAppId);
    expect(wikiCourseAppId).toBe('org.openedx.frontend.app.authoring.wikiCourseApp');
    expect(wikiCourseAppWidgetId).toBe('org.openedx.frontend.widget.authoring.wikiCourseAppSettings.v1');
    expect(app.slots).toEqual([expect.objectContaining({
      slotId: 'org.openedx.frontend.slot.authoring.courseAppSettings.v1',
      id: wikiCourseAppWidgetId,
      role: 'org.openedx.frontend.role.authoring.courseAppSettings.wiki',
      op: WidgetOperationTypes.APPEND,
    })]);
    expect(app.provides).toBeUndefined();
  });

  it('loads the settings when they show, with the slot\'s props', async () => {
    const [{ component: Widget }] = app.slots as { component: React.ComponentType<CourseAppSettingsSlotProps>; }[];

    render(<Widget courseAppId="wiki" courseId="course-v1:Org+TS100+24" onClose={jest.fn()} />);

    expect(await screen.findByText('Wiki settings: courseAppId, courseId, onClose')).toBeInTheDocument();
  });
});
