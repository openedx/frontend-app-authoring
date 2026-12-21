import type { ComponentType } from 'react';
import { WidgetOperationTypes } from '@openedx/frontend-base';

import type { CourseAppSettingsSlotProps } from '@src/slots/CourseAppSettingsSlot/types';
import { initializeMocks, render, screen } from '@src/testUtils';

import { courseAppSettingsApp } from './courseAppSettingsApp';
// The widget loads this alert lazily when the settings form's code fails to load. Import it up front, so it renders
// without waiting.
import './CourseAppSettingsError';
import messages from './messages';

// A settings form that lists the props it gets. It is defined in this module, so there is nothing else to import up
// front.
const Probe = (props: CourseAppSettingsSlotProps) => (
  <p>
    {Object.entries(props).sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => (
      `${key}=${typeof value === 'function' ? 'function' : JSON.stringify(value)}`
    )).join(' ')}
  </p>
);

const makeApp = (load = jest.fn(() => Promise.resolve({ default: Probe }))) => ({
  app: courseAppSettingsApp({
    appId: 'org.example.app.myCourseApp',
    widgetId: 'org.example.widget.myCourseAppSettings',
    courseAppId: 'my_course_app',
    load,
  }),
  load,
});

const widgetOf = (app: ReturnType<typeof makeApp>['app']) =>
  (
    app.slots as { component: ComponentType<CourseAppSettingsSlotProps>; }[]
  )[0].component;

const props = { courseAppId: 'my_course_app', courseId: 'course-v1:Org+TS100+24', onClose: jest.fn() };

describe('courseAppSettingsApp', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('adds the widget to the course app settings slot, with the course app\'s role', () => {
    const { app } = makeApp();

    expect(app.appId).toBe('org.example.app.myCourseApp');
    expect(app.slots).toEqual([{
      slotId: 'org.openedx.frontend.slot.authoring.courseAppSettings.v1',
      id: 'org.example.widget.myCourseAppSettings',
      role: 'org.openedx.frontend.role.authoring.courseAppSettings.my_course_app',
      op: WidgetOperationTypes.APPEND,
      component: expect.any(Function),
    }]);
    expect(app.provides).toBeUndefined();
  });

  it('loads the settings when they show, and hands them all the slot\'s props', async () => {
    const { app, load } = makeApp();
    const Widget = widgetOf(app);
    expect(load).not.toHaveBeenCalled();

    render(<Widget {...props} />);

    expect(
      await screen.findByText('courseAppId="my_course_app" courseId="course-v1:Org+TS100+24" onClose=function'),
    ).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('shows an error and logs it when the settings fail to load, and tries again the next time', async () => {
    const trace = jest.spyOn(console, 'trace').mockImplementation(() => {});
    const error = new Error('Loading chunk failed');
    const load = jest.fn()
      .mockRejectedValueOnce(error)
      .mockResolvedValueOnce({ default: Probe });
    const Widget = widgetOf(makeApp(load).app);

    const { unmount } = render(<Widget {...props} />);

    expect(await screen.findByText(messages.errorShowingConfiguration.defaultMessage)).toBeInTheDocument();
    expect(trace).toHaveBeenCalledWith(error);
    unmount();

    render(<Widget {...props} />);

    expect(await screen.findByText(/courseAppId="my_course_app"/)).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(2);
  });
});
