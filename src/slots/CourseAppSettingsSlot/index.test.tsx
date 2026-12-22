import {
  LayoutOperationTypes,
  useSlotContext,
  useWidgets,
  WidgetOperationTypes,
} from '@openedx/frontend-base';

import messages from '@src/pages-and-resources/messages';
import {
  addSlotOperations,
  addTestApp,
  initializeMocks,
  render,
  screen,
} from '@src/testUtils';
import { calculatorCourseAppWidgetId } from '@src/widgets/CalculatorCourseApp';

import CourseAppSettingsSlot, { courseAppSettingsRole, courseAppSettingsSlotId } from '.';
import { addCourseAppSettingsApps } from './testUtils';

const props = {
  courseAppId: 'my_course_app',
  courseId: 'course-v1:Org+TS100+24',
  onClose: jest.fn(),
};
const widgetId = 'org.example.widget.myCourseAppSettings';

const addSettings = (courseAppId = 'my_course_app', id = widgetId, text = 'My course app settings') => {
  const Settings = jest.fn<JSX.Element, [object]>(() => <p>{text}</p>);
  addTestApp({
    slots: [{
      slotId: courseAppSettingsSlotId,
      id,
      role: courseAppSettingsRole(courseAppId),
      op: WidgetOperationTypes.APPEND,
      component: Settings,
    }],
  });
  return Settings;
};

const errorMessage = messages.errorShowingConfiguration.defaultMessage;

describe('CourseAppSettingsSlot', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('has its documented ID', () => {
    expect(courseAppSettingsSlotId).toBe('org.openedx.frontend.slot.authoring.courseAppSettings.v1');
  });

  it('gives each course app its documented role', () => {
    expect(courseAppSettingsRole('my_course_app')).toBe(
      'org.openedx.frontend.role.authoring.courseAppSettings.my_course_app',
    );
  });

  it('shows an error when no widget has the role for the course app', () => {
    render(<CourseAppSettingsSlot {...props} />);

    expect(screen.getByText(errorMessage)).toBeInTheDocument();
  });

  it('shows the widget with the role for the course app, which receives its props', () => {
    const Settings = addSettings();

    render(<CourseAppSettingsSlot {...props} />);

    expect(screen.getByText('My course app settings')).toBeInTheDocument();
    expect(screen.queryByText(errorMessage)).not.toBeInTheDocument();
    expect(Settings.mock.calls[0][0]).toEqual(props);
  });

  it('shows only the settings for the course app', () => {
    addSettings('another_course_app');

    render(<CourseAppSettingsSlot {...props} />);

    expect(screen.queryByText('My course app settings')).not.toBeInTheDocument();
    expect(screen.getByText(errorMessage)).toBeInTheDocument();
  });

  it('shows only the last of several widgets with the role for the course app', () => {
    addSettings('my_course_app', 'org.example.widget.firstSettings', 'First settings');
    addSettings('my_course_app', 'org.example.widget.secondSettings', 'Second settings');

    render(<CourseAppSettingsSlot {...props} />);

    expect(screen.queryByText('First settings')).not.toBeInTheDocument();
    expect(screen.getByText('Second settings')).toBeInTheDocument();
  });

  it('shows an error again once a site removes the widget', () => {
    addSettings();
    addSlotOperations([{ slotId: courseAppSettingsSlotId, op: WidgetOperationTypes.REMOVE, relatedId: widgetId }]);

    render(<CourseAppSettingsSlot {...props} />);

    expect(screen.queryByText('My course app settings')).not.toBeInTheDocument();
    expect(screen.getByText(errorMessage)).toBeInTheDocument();
  });

  describe('with Authoring\'s course apps', () => {
    const calculatorProps = { ...props, courseAppId: 'calculator' };

    beforeEach(() => {
      addCourseAppSettingsApps();
    });

    it('shows a site\'s replacement of a built-in course app\'s settings that has the same role', () => {
      addSlotOperations([{
        slotId: courseAppSettingsSlotId,
        id: 'org.example.widget.calculatorSettings',
        role: courseAppSettingsRole('calculator'),
        op: WidgetOperationTypes.REPLACE,
        relatedId: calculatorCourseAppWidgetId,
        element: <p>My calculator settings</p>,
      }]);

      render(<CourseAppSettingsSlot {...calculatorProps} />);

      expect(screen.getByText('My calculator settings')).toBeInTheDocument();
    });

    it('shows an error for a replacement of a built-in course app\'s settings without the role', () => {
      addSlotOperations([{
        slotId: courseAppSettingsSlotId,
        id: 'org.example.widget.calculatorSettings',
        op: WidgetOperationTypes.REPLACE,
        relatedId: calculatorCourseAppWidgetId,
        element: <p>My calculator settings</p>,
      }]);

      render(<CourseAppSettingsSlot {...calculatorProps} />);

      expect(screen.queryByText('My calculator settings')).not.toBeInTheDocument();
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });

    it('shows a widget a site appends with the role of a built-in course app\'s settings, in their place', () => {
      addSettings('calculator', 'org.example.widget.calculatorSettings', 'My calculator settings');

      render(<CourseAppSettingsSlot {...calculatorProps} />);

      expect(screen.getByText('My calculator settings')).toBeInTheDocument();
    });
  });

  it('lets a site replace its default content, under the same ID', () => {
    addSlotOperations([{
      slotId: courseAppSettingsSlotId,
      id: 'defaultContent',
      op: WidgetOperationTypes.REPLACE,
      relatedId: 'defaultContent',
      element: <p>No settings here</p>,
    }]);

    render(<CourseAppSettingsSlot {...props} />);

    expect(screen.getByText('No settings here')).toBeInTheDocument();
  });

  it('lets a site replace its layout', () => {
    addSettings();
    const Layout = () => {
      const { courseAppId } = useSlotContext() as unknown as typeof props;
      return <div>{useWidgets().length} widgets for {courseAppId}</div>;
    };
    addSlotOperations([{ slotId: courseAppSettingsSlotId, op: LayoutOperationTypes.REPLACE, component: Layout }]);

    render(<CourseAppSettingsSlot {...props} />);

    expect(screen.getByText('2 widgets for my_course_app')).toBeInTheDocument();
  });
});
