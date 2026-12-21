import { renderHook } from '@testing-library/react';
import { WidgetOperationTypes } from '@openedx/frontend-base';

import type { CourseAppSettingsSlotProps } from '@src/slots/CourseAppSettingsSlot/types';
import { addCourseAppSettingsApps } from '@src/slots/CourseAppSettingsSlot/testUtils';
import { useCourseAppSettings } from '@src/slots/CourseAppSettingsSlot/useCourseAppSettings';
import { addTestApp, initializeMocks, render, screen } from '@src/testUtils';
// The app loads this module lazily. Import it up front so the widget renders without waiting.
import './settings/Settings';

import app, { xpertUnitSummaryCourseAppId, xpertUnitSummaryCourseAppWidgetId } from './app';

// A stand-in for the settings form that lists the props it gets.
jest.mock('./settings/Settings', () => ({
  __esModule: true,
  default: (props: object) => <p>Xpert unit summaries settings: {Object.keys(props).sort().join(', ')}</p>,
}));

describe('the Xpert unit summaries course app', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('adds its settings to the course app settings slot, for the `xpert_unit_summary` course app', () => {
    expect(app.appId).toBe(xpertUnitSummaryCourseAppId);
    expect(xpertUnitSummaryCourseAppId).toBe('org.openedx.frontend.app.authoring.xpertUnitSummaryCourseApp');
    expect(xpertUnitSummaryCourseAppWidgetId).toBe(
      'org.openedx.frontend.widget.authoring.xpertUnitSummaryCourseAppSettings.v1',
    );
    expect(app.slots).toEqual([expect.objectContaining({
      slotId: 'org.openedx.frontend.slot.authoring.courseAppSettings.v1',
      id: xpertUnitSummaryCourseAppWidgetId,
      role: 'org.openedx.frontend.role.authoring.courseAppSettings.xpert_unit_summary',
      op: WidgetOperationTypes.APPEND,
    })]);
    expect(app.provides).toBeUndefined();
  });

  it('loads the settings when they show, with the slot\'s props', async () => {
    const [{ component: Widget }] = app.slots as { component: React.ComponentType<CourseAppSettingsSlotProps>; }[];

    render(<Widget courseAppId="xpert_unit_summary" courseId="course-v1:Org+TS100+24" onClose={jest.fn()} />);

    expect(await screen.findByText('Xpert unit summaries settings: courseAppId, courseId, onClose'))
      .toBeInTheDocument();
  });

  // Authoring does not insert this app by default. A site whose backend has the course app adds it to its config.
  it('gives the course app its settings only in a site that adds it', () => {
    const hasSettings = () => renderHook(() => useCourseAppSettings()).result.current.hasSettings('xpert_unit_summary');
    addCourseAppSettingsApps();
    expect(hasSettings()).toBe(false);

    addTestApp(app);

    expect(hasSettings()).toBe(true);
  });
});
