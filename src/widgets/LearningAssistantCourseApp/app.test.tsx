import { renderHook } from '@testing-library/react';
import { WidgetOperationTypes } from '@openedx/frontend-base';

import type { CourseAppSettingsSlotProps } from '@src/slots/CourseAppSettingsSlot/types';
import { addCourseAppSettingsApps } from '@src/slots/CourseAppSettingsSlot/testUtils';
import { useCourseAppSettings } from '@src/slots/CourseAppSettingsSlot/useCourseAppSettings';
import { addTestApp, initializeMocks, render, screen } from '@src/testUtils';
// The module the app loads lazily, loaded up front so the widget renders without waiting on it.
import './settings/Settings';

import app, { learningAssistantCourseAppId, learningAssistantCourseAppWidgetId } from './app';

// The settings stand in for themselves, and show the props they get.
jest.mock('./settings/Settings', () => ({
  __esModule: true,
  default: (props: object) => <p>Learning Assistant settings: {Object.keys(props).sort().join(', ')}</p>,
}));

describe('the Learning Assistant course app', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('adds its settings to the course app settings slot, for the `learning_assistant` course app', () => {
    expect(app.appId).toBe(learningAssistantCourseAppId);
    expect(learningAssistantCourseAppId).toBe('org.openedx.frontend.app.authoring.learningAssistantCourseApp');
    expect(learningAssistantCourseAppWidgetId).toBe(
      'org.openedx.frontend.widget.authoring.learningAssistantCourseAppSettings.v1',
    );
    expect(app.slots).toEqual([expect.objectContaining({
      slotId: 'org.openedx.frontend.slot.authoring.courseAppSettings.v1',
      id: learningAssistantCourseAppWidgetId,
      role: 'org.openedx.frontend.role.authoring.courseAppSettings.learning_assistant',
      op: WidgetOperationTypes.APPEND,
    })]);
    expect(app.provides).toBeUndefined();
  });

  it('loads the settings when they show, with the slot\'s props', async () => {
    const [{ component: Widget }] = app.slots as { component: React.ComponentType<CourseAppSettingsSlotProps>; }[];

    render(<Widget courseAppId="learning_assistant" courseId="course-v1:Org+TS100+24" onClose={jest.fn()} />);

    expect(await screen.findByText('Learning Assistant settings: courseAppId, courseId, onClose')).toBeInTheDocument();
  });

  // Authoring does not insert it: a site whose backend has the course app adds the app to its config.
  it('gives the course app its settings only in a site that adds it', () => {
    const hasSettings = () => renderHook(() => useCourseAppSettings()).result.current.hasSettings('learning_assistant');
    addCourseAppSettingsApps();
    expect(hasSettings()).toBe(false);

    addTestApp(app);

    expect(hasSettings()).toBe(true);
  });
});
