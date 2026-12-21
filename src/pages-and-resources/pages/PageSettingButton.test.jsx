// @ts-check
import { WidgetOperationTypes } from '@openedx/frontend-base';
import { Route, Routes } from 'react-router-dom';

import {
  addSlotOperations,
  addTestApp,
  screen,
  render,
  initializeMocks,
  fireEvent,
} from '@src/testUtils';
import { addCourseAppSettingsApps } from '@src/slots/CourseAppSettingsSlot/testUtils';
import PageSettingButton from './PageSettingButton';
import { useCourseUserPermissions } from '@src/authz/hooks';
import PagesAndResourcesProvider from '@src/pages-and-resources/PagesAndResourcesProvider';

jest.mock('@src/authz/hooks', () => ({
  ...jest.requireActual('@src/authz/hooks'),
  useCourseUserPermissions: jest.fn(),
}));

const defaultProps = {
  id: 'page_id',
  courseId: 'course-v1:edX+DemoX+Demo_Course',
  legacyLink: 'http://legacylink.com/tabs',
  allowedOperations: { configure: true, enable: true },
};

const renderComponent = (props = {}, { isEditable = true, canManageAdvancedSettings = true } = {}) => {
  jest.mocked(useCourseUserPermissions).mockReturnValue({
    isLoading: false,
    isAuthzEnabled: true,
    canManageAdvancedSettings,
  });
  return render(
    <PagesAndResourcesProvider courseId={defaultProps.courseId} isEditable={isEditable}>
      <PageSettingButton {...defaultProps} {...props} />
    </PagesAndResourcesProvider>,
  );
};

// A course app whose settings Authoring has.
const withSettings = { id: 'calculator', legacyLink: null };

describe('PageSettingButton', () => {
  beforeEach(() => {
    initializeMocks();
    addCourseAppSettingsApps();
  });

  it('renders the settings button with the new textbooks page link', () => {
    renderComponent({ legacyLink: 'http://legacylink.com/textbooks' });

    const linkElement = screen.getByRole('link');
    expect(linkElement).toHaveAttribute('href', `/course/${defaultProps.courseId}/page-id`);
  });

  it('does not render link when legacyLink prop value incorrect', () => {
    renderComponent({ legacyLink: 'http://legacylink.com/some-value' });

    expect(screen.queryByRole('link')).toBeNull();
  });

  it('renders the settings button with the new custom pages link', () => {
    renderComponent();

    const linkElement = screen.getByRole('link');
    expect(linkElement).toHaveAttribute('href', `/course/${defaultProps.courseId}/page-id`);
  });

  it('does not render an icon button when not editable', () => {
    renderComponent(withSettings, { isEditable: false });

    const button = screen.queryByRole('button');
    expect(button).not.toBeInTheDocument();
  });

  it('renders icon button when is editable', () => {
    renderComponent(withSettings, { isEditable: true });

    const button = screen.getByRole('button');
    expect(button).toBeInTheDocument();
  });

  it('renders arrow link when user is editable', () => {
    renderComponent({ legacyLink: 'http://legacylink.com/textbooks' }, { isEditable: true });

    const linkElement = screen.getByRole('link');
    expect(linkElement).toBeInTheDocument();
  });

  it('does not render when no legacyLink and cannot configure', () => {
    renderComponent({ ...withSettings, allowedOperations: null });

    expect(screen.queryByRole('button')).toBeNull();
  });

  it('navigates to settings page when settings gear button clicked', () => {
    renderComponent({ ...withSettings, legacyLink: 'http://legacylink.com/some-value' });

    const button = screen.getByRole('button');
    expect(button).toBeInTheDocument();
    expect(button).not.toBeDisabled();
    fireEvent.click(button);
  });

  it('opens the course app\'s settings route from the gear', () => {
    jest.mocked(useCourseUserPermissions).mockReturnValue({
      isLoading: false,
      isAuthzEnabled: true,
      canManageAdvancedSettings: true,
    });
    const settingsPath = `/course/${defaultProps.courseId}/pages-and-resources/calculator/settings`;
    render(
      <PagesAndResourcesProvider courseId={defaultProps.courseId} isEditable>
        <Routes>
          <Route path={settingsPath} element={<p>Calculator settings route</p>} />
          <Route path="*" element={<PageSettingButton {...defaultProps} {...withSettings} />} />
        </Routes>
      </PagesAndResourcesProvider>,
    );

    fireEvent.click(screen.getByRole('button'));

    expect(screen.getByText('Calculator settings route')).toBeInTheDocument();
  });

  it('has no gear for a course app with no settings widget', () => {
    renderComponent({ id: 'some_course_app', legacyLink: null });

    expect(screen.queryByRole('button')).toBeNull();
  });

  it('has no gear for a course app whose settings widget a site removed', () => {
    addSlotOperations([{
      slotId: 'org.openedx.frontend.slot.authoring.courseAppSettings.v1',
      op: WidgetOperationTypes.REMOVE,
      relatedId: 'org.openedx.frontend.widget.authoring.calculatorCourseAppSettings.v1',
    }]);
    renderComponent(withSettings);

    expect(screen.queryByRole('button')).toBeNull();
  });

  it('has a gear for discussions, whose settings are a widget like the other course apps\'', () => {
    renderComponent({ id: 'discussion', legacyLink: null });

    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('has no gear for discussions once a site removes their settings widget', () => {
    addSlotOperations([{
      slotId: 'org.openedx.frontend.slot.authoring.courseAppSettings.v1',
      op: WidgetOperationTypes.REMOVE,
      relatedId: 'org.openedx.frontend.widget.authoring.discussionsCourseAppSettings.v1',
    }]);
    renderComponent({ id: 'discussion', legacyLink: null });

    expect(screen.queryByRole('button')).toBeNull();
  });

  it('has a gear for a course app whose settings another app provides', () => {
    addTestApp({
      slots: [{
        slotId: 'org.openedx.frontend.slot.authoring.courseAppSettings.v1',
        id: 'org.example.widget.myCourseAppSettings',
        role: 'org.openedx.frontend.role.authoring.courseAppSettings.my_course_app',
        op: WidgetOperationTypes.APPEND,
        element: <p>My course app's settings</p>,
      }],
    });
    renderComponent({ id: 'my_course_app', legacyLink: null });

    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('renders disabled gear for progress app when user lacks MANAGE_ADVANCED_SETTINGS', () => {
    renderComponent(
      { id: 'progress', legacyLink: null },
      { canManageAdvancedSettings: false },
    );

    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
  });

  it('renders enabled gear for progress app when user has MANAGE_ADVANCED_SETTINGS', () => {
    renderComponent(
      { id: 'progress', legacyLink: null },
      { canManageAdvancedSettings: true },
    );

    const button = screen.getByRole('button');
    expect(button).not.toBeDisabled();
  });

  it('renders disabled gear for wiki app when user lacks MANAGE_ADVANCED_SETTINGS', () => {
    renderComponent(
      { id: 'wiki', legacyLink: null },
      { canManageAdvancedSettings: false },
    );

    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
  });

  it('renders enabled gear for wiki app when user has MANAGE_ADVANCED_SETTINGS', () => {
    renderComponent(
      { id: 'wiki', legacyLink: null },
      { canManageAdvancedSettings: true },
    );

    const button = screen.getByRole('button');
    expect(button).not.toBeDisabled();
  });

  it('renders enabled gear for other apps even when MANAGE_ADVANCED_SETTINGS is false', () => {
    renderComponent(
      { id: 'discussion', legacyLink: null },
      { canManageAdvancedSettings: false },
    );

    const button = screen.getByRole('button');
    expect(button).not.toBeDisabled();
  });
});
