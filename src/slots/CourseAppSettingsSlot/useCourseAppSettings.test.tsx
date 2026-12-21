import { renderHook } from '@testing-library/react';
import { WidgetOperationTypes } from '@openedx/frontend-base';

import { addSlotOperations, addTestApp, initializeMocks } from '@src/testUtils';

import { courseAppSettingsRole, courseAppSettingsSlotId } from './slotId';
import { addCourseAppSettingsApps } from './testUtils';
import { useCourseAppSettings } from './useCourseAppSettings';

const renderLookup = () => renderHook(() => useCourseAppSettings()).result.current;

const calculatorWidgetId = 'org.openedx.frontend.widget.authoring.calculatorCourseAppSettings.v1';

describe('useCourseAppSettings', () => {
  beforeEach(() => {
    initializeMocks();
    addCourseAppSettingsApps();
  });

  it.each([
    'calculator',
    'dates',
    'discussion',
    'edxnotes',
    'live',
    'ora_settings',
    'proctoring',
    'progress',
    'teams',
    'wiki',
  ])('has settings for Authoring\'s course app %s', (courseAppId) => {
    expect(renderLookup().hasSettings(courseAppId)).toBe(true);
  });

  // Their apps ship with Authoring, but a site adds them.
  it.each([
    'learning_assistant',
    'xpert_unit_summary',
  ])('has no settings by default for the course app %s', (courseAppId) => {
    expect(renderLookup().hasSettings(courseAppId)).toBe(false);
  });

  it('has no settings for a course app no widget has the role for', () => {
    const { hasSettings } = renderLookup();
    expect(hasSettings('textbooks')).toBe(false);
    expect(hasSettings('')).toBe(false);
  });

  // One REMOVE takes a course app's settings out, wherever this app asks about them.
  it('has no settings for a course app whose widget a site removed', () => {
    addSlotOperations([{
      slotId: courseAppSettingsSlotId,
      op: WidgetOperationTypes.REMOVE,
      relatedId: calculatorWidgetId,
    }]);
    const { hasSettings } = renderLookup();
    expect(hasSettings('calculator')).toBe(false);
    expect(hasSettings('wiki')).toBe(true);
  });

  it('has settings for a course app a later app adds a widget with the role for', () => {
    addTestApp({
      slots: [{
        slotId: courseAppSettingsSlotId,
        id: 'org.example.widget.myCourseAppSettings',
        role: courseAppSettingsRole('my_course_app'),
        op: WidgetOperationTypes.APPEND,
        element: <p>My course app settings</p>,
      }],
    });
    expect(renderLookup().hasSettings('my_course_app')).toBe(true);
  });

  it('has settings for a course app whose built-in settings a site replaced with a widget of the same role', () => {
    addSlotOperations([{
      slotId: courseAppSettingsSlotId,
      id: 'org.example.widget.calculatorSettings',
      role: courseAppSettingsRole('calculator'),
      op: WidgetOperationTypes.REPLACE,
      relatedId: calculatorWidgetId,
      element: <p>My calculator settings</p>,
    }]);
    expect(renderLookup().hasSettings('calculator')).toBe(true);
  });
});
