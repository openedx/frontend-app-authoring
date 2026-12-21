import userEvent from '@testing-library/user-event';
import { getSiteConfig, setSiteConfig } from '@openedx/frontend-base';
import { Helmet } from 'react-helmet';
import app from '@src/app';
import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import { useCourseUserPermissions } from '@src/authz/hooks';
import { mockWaffleFlags } from '@src/data/apiHooks.mock';
import {
  render as baseRender,
  defaultUser,
  fireEvent,
  initializeMocks,
  screen,
  waitFor,
} from '@src/testUtils';
import { getCourseAdvancedSettingsApiUrl, getCourseDetailsUrl } from '@src/data/api';
import { advancedSettingsMock } from './__mocks__';
import { getProctoringErrorsApiUrl } from './data/api';
import AdvancedSettings from './AdvancedSettings';
import helpSidebarMessages from '@src/generic/help-sidebar/messages';
import messages from './messages';

let axiosMock;
const mockPathname = '/foo-bar';
const courseId = '123';

// Mock the TextareaAutosize component
jest.mock('react-textarea-autosize', () =>
  jest.fn((props) => (
    <textarea
      {...props}
      onFocus={() => {}}
    />
  )));

jest.mock('@src/authz/hooks', () => ({
  ...jest.requireActual('@src/authz/hooks'),
  useCourseUserPermissions: jest.fn(),
}));

const render = () =>
  baseRender(
    <CourseAuthoringProvider courseId={courseId}>
      <AdvancedSettings />
    </CourseAuthoringProvider>,
    { path: mockPathname },
  );

describe('<AdvancedSettings />', () => {
  beforeEach(() => {
    const mocks = initializeMocks();
    axiosMock = mocks.axiosMock;
    axiosMock
      .onGet(getCourseAdvancedSettingsApiUrl(courseId), { params: { fetch_all: 0 } })
      .reply(200, advancedSettingsMock);

    mockWaffleFlags({ enableAuthzCourseAuthoring: false });

    jest.mocked(useCourseUserPermissions).mockReturnValue({
      isLoading: false,
      isAuthzEnabled: false,
      canViewAdvancedSettings: true,
      canManageAdvancedSettings: true,
    } as ReturnType<typeof useCourseUserPermissions>);
  });

  it('should render placeholder when settings fetch returns 403', async () => {
    axiosMock
      .onGet(getCourseAdvancedSettingsApiUrl(courseId), { params: { fetch_all: 0 } })
      .reply(403);
    render();
    expect(await screen.findByText(/Under Construction/i)).toBeInTheDocument();
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('main')).toContainElement(screen.getByText(/Under Construction/i));
  });

  it('shows the loading spinner in the page\'s one main landmark', async () => {
    jest.mocked(useCourseUserPermissions).mockReturnValue({
      isLoading: true,
    } as ReturnType<typeof useCourseUserPermissions>);
    render();
    const spinner = await screen.findByRole('status');
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('main')).toContainElement(spinner);
  });

  it('sets the page title and renders the whole page as its one main landmark', async () => {
    axiosMock
      .onGet(getCourseDetailsUrl(courseId, defaultUser.username))
      .reply(200, { course_id: courseId, name: 'Demonstration Course' });
    render();

    const textarea = await screen.findByLabelText(/Advanced Module List/i);
    await waitFor(() => {
      expect(Helmet.peek().title).toEqual(`Advanced settings | Demonstration Course | ${getSiteConfig().siteName}`);
    });
    expect(screen.getAllByRole('main')).toHaveLength(1);
    const main = screen.getByRole('main');
    expect(main).toContainElement(screen.getByText(messages.headingTitle.defaultMessage, {
      selector: 'h2.sub-header-title',
    }));
    expect(main).toContainElement(textarea);
    expect(main).toContainElement(document.querySelector<HTMLElement>('.help-sidebar'));
  });

  it('should render without errors', async () => {
    render();
    expect(await screen.findByText(messages.headingSubtitle.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages.headingTitle.defaultMessage, {
      selector: 'h2.sub-header-title',
    })).toBeInTheDocument();
    expect(screen.getByText(messages.policy.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(/Do not modify these policies unless you are familiar with their purpose./i))
      .toBeInTheDocument();
  });

  it('should render setting element', async () => {
    render();
    expect(await screen.findByText(/Advanced Module List/i)).toBeInTheDocument();
    expect(screen.queryByText('Certificate web/html view enabled')).toBeNull();
  });

  it('should change to onСhange', async () => {
    render();
    const textarea = await screen.findByLabelText(/Advanced Module List/i);
    expect(textarea).toBeInTheDocument();
    fireEvent.change(textarea, { target: { value: '[1, 2, 3]' } });
    expect(textarea).toHaveValue('[1, 2, 3]');
  });

  it('should display a warning alert', async () => {
    render();
    const textarea = await screen.findByLabelText(/Advanced Module List/i);
    fireEvent.change(textarea, { target: { value: '[3, 2, 1]' } });
    expect(screen.getByText(messages.buttonCancelText.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages.buttonSaveText.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages.alertWarning.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages.alertWarningDescriptions.defaultMessage)).toBeInTheDocument();
  });

  it('should display a tooltip on clicking on the icon', async () => {
    const user = userEvent.setup();
    render();
    const button = await screen.findByLabelText(/Show help text/i);
    await user.click(button);
    expect(screen.getByText(/Enter the names of the advanced modules to use in your course./i)).toBeInTheDocument();
  });

  it('should change deprecated button text', async () => {
    const user = userEvent.setup();
    render();
    const showDeprecatedItemsBtn = await screen.findByText(/Show Deprecated Settings/i);
    expect(showDeprecatedItemsBtn).toBeInTheDocument();
    await user.click(showDeprecatedItemsBtn);
    expect(screen.getByText(/Hide Deprecated Settings/i)).toBeInTheDocument();
    expect(screen.getByText('Certificate web/html view enabled')).toBeInTheDocument();
  });

  it('should reset to default value on click on Cancel button', async () => {
    const user = userEvent.setup();
    render();
    const textarea = await screen.findByLabelText(/Advanced Module List/i);
    fireEvent.change(textarea, { target: { value: '[3, 2, 1]' } });
    expect(textarea).toHaveValue('[3, 2, 1]');
    await user.click(screen.getByText(messages.buttonCancelText.defaultMessage));
    expect(textarea).toHaveValue('[]');
  });

  it('should update the textarea value and display the updated value after clicking "Change manually"', async () => {
    const user = userEvent.setup();
    render();
    const textarea = await screen.findByLabelText(/Advanced Module List/i);
    fireEvent.change(textarea, { target: { value: '[3, 2, 1,' } });
    fireEvent.blur(textarea);
    expect(textarea).toHaveValue('[3, 2, 1,');
    await user.click(screen.getByText('Save changes'));
    await user.click(await screen.findByText('Change manually'));
    expect(textarea).toHaveValue('[3, 2, 1,');
  });

  it('should show success alert after save', async () => {
    const user = userEvent.setup();
    render();
    const textarea = await screen.findByLabelText(/Advanced Module List/i);
    fireEvent.change(textarea, { target: { value: '[3, 2, 1]' } });
    expect(textarea).toHaveValue('[3, 2, 1]');
    axiosMock
      .onPatch(getCourseAdvancedSettingsApiUrl(courseId))
      .reply(200, {
        ...advancedSettingsMock,
        advancedModules: {
          ...advancedSettingsMock.advancedModules,
          value: [3, 2, 1],
        },
      });
    await user.click(screen.getByText('Save changes'));
    expect(screen.getByText('Your policy changes have been saved.')).toBeInTheDocument();
  });

  it('should show error modal on save failure', async () => {
    const user = userEvent.setup();
    render();
    const textarea = await screen.findByLabelText(/Advanced Module List/i);
    fireEvent.change(textarea, { target: { value: '[3, 2, 1]' } });
    axiosMock
      .onPatch(getCourseAdvancedSettingsApiUrl(courseId))
      .reply(500);
    await user.click(screen.getByText('Save changes'));
    expect(await screen.findByText('Validation error while saving')).toBeInTheDocument();
  });

  it('should render without errors when authz.enable_course_authoring flag is enabled and the user is authorized', async () => {
    mockWaffleFlags({ enableAuthzCourseAuthoring: true });
    jest.mocked(useCourseUserPermissions).mockReturnValue({
      isLoading: false,
      isAuthzEnabled: true,
      canViewAdvancedSettings: true,
      canManageAdvancedSettings: true,
    } as ReturnType<typeof useCourseUserPermissions>);
    render();
    expect(await screen.findByText(messages.headingSubtitle.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages.headingTitle.defaultMessage, {
      selector: 'h2.sub-header-title',
    })).toBeInTheDocument();
    expect(screen.getByText(messages.policy.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(/Do not modify these policies unless you are familiar with their purpose./i))
      .toBeInTheDocument();
  });

  it('should show permission alert when authz.enable_course_authoring flag is enabled and the user is not authorized', async () => {
    mockWaffleFlags({ enableAuthzCourseAuthoring: true });
    jest.mocked(useCourseUserPermissions).mockReturnValue({
      isLoading: false,
      isAuthzEnabled: true,
      canViewAdvancedSettings: false,
    } as ReturnType<typeof useCourseUserPermissions>);
    render();
    expect(await screen.findByTestId('permissionDeniedAlert')).toBeInTheDocument();
  });

  it('should show permission denied alert when the user is not authorized', async () => {
    mockWaffleFlags({ enableAuthzCourseAuthoring: true });
    jest.mocked(useCourseUserPermissions).mockReturnValue({
      isLoading: false,
      isAuthzEnabled: true,
      canViewAdvancedSettings: false,
    } as ReturnType<typeof useCourseUserPermissions>);
    axiosMock
      .onGet(getCourseAdvancedSettingsApiUrl(courseId), { params: { fetch_all: 0 } })
      .reply(403);
    render();
    expect(await screen.findByTestId('permissionDeniedAlert')).toBeInTheDocument();
    expect(screen.queryByText(/Under Construction/i)).not.toBeInTheDocument();
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('main')).toContainElement(screen.getByTestId('permissionDeniedAlert'));
  });

  it('should show view-only alert and disable editing when user has view but not manage permission', async () => {
    mockWaffleFlags({ enableAuthzCourseAuthoring: true });
    jest.mocked(useCourseUserPermissions).mockReturnValue({
      isLoading: false,
      isAuthzEnabled: true,
      canViewAdvancedSettings: true,
      canManageAdvancedSettings: false,
    } as ReturnType<typeof useCourseUserPermissions>);
    render();
    expect(await screen.findByTestId('viewOnlyPermissionsAlert')).toBeInTheDocument();
    expect(await screen.findByText(messages.headingSubtitle.defaultMessage)).toBeInTheDocument();
    const textarea = screen.getByLabelText(/Advanced Module List/i);
    expect(textarea).toBeDisabled();
    expect(screen.queryByText(messages.buttonSaveText.defaultMessage)).not.toBeInTheDocument();
    expect(screen.queryByText(messages.buttonCancelText.defaultMessage)).not.toBeInTheDocument();
  });

  it('should render proctoring errors and link to the proctored exam settings page', async () => {
    const proctoredExamSettingsUrl = `/course/${courseId}/pages-and-resources/proctoring/settings`;
    axiosMock
      .onGet(`${getProctoringErrorsApiUrl()}${courseId}`)
      .reply(200, {
        mfe_proctored_exam_settings_url: proctoredExamSettingsUrl,
        proctoring_errors: [
          { key: 'proctoring_provider', message: 'Invalid provider', model: { display_name: 'Proctoring Provider' } },
        ],
      });
    jest.mocked(useCourseUserPermissions).mockReturnValue({
      isLoading: false,
      isAuthzEnabled: false,
      canViewAdvancedSettings: true,
      canManageAdvancedSettings: true,
      canManagePagesAndResources: true,
    } as ReturnType<typeof useCourseUserPermissions>);
    render();

    expect(await screen.findByText('Invalid provider')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: helpSidebarMessages.sidebarLinkToProctoredExamSettings.defaultMessage }))
      .toHaveAttribute('href', proctoredExamSettingsUrl);
  });

  it('links to the proctored exam settings and the other settings pages through the router', async () => {
    const proctoredExamSettingsUrl = `/course/${courseId}/pages-and-resources/proctoring/settings`;
    axiosMock
      .onGet(`${getProctoringErrorsApiUrl()}${courseId}`)
      .reply(200, { mfe_proctored_exam_settings_url: proctoredExamSettingsUrl, proctoring_errors: [] });
    jest.mocked(useCourseUserPermissions).mockReturnValue({
      isLoading: false,
      isAuthzEnabled: false,
      canViewAdvancedSettings: true,
      canManageAdvancedSettings: true,
      canViewGradingSettings: true,
      canViewGroupConfigurations: true,
      canManagePagesAndResources: true,
    } as ReturnType<typeof useCourseUserPermissions>);
    // Authoring's routes at `/authoring`, in a site served under `/site`.
    setSiteConfig({ ...getSiteConfig(), apps: [app] });
    baseRender(
      <CourseAuthoringProvider courseId={courseId}>
        <AdvancedSettings />
      </CourseAuthoringProvider>,
      {
        path: '/authoring/course/:courseId/settings/advanced',
        routerProps: { basename: '/site', initialEntries: [`/site/authoring/course/${courseId}/settings/advanced`] },
      },
    );

    const proctoringLink = await screen.findByRole('link', {
      name: helpSidebarMessages.sidebarLinkToProctoredExamSettings.defaultMessage,
    });
    expect(proctoringLink).toHaveAttribute('href', `/site/authoring${proctoredExamSettingsUrl}`);
    expect(screen.getByRole('link', { name: helpSidebarMessages.sidebarLinkToGrading.defaultMessage }))
      .toHaveAttribute('href', `/site/authoring/course/${courseId}/settings/grading`);
    expect(screen.getByRole('link', { name: helpSidebarMessages.sidebarLinkToGroupConfigurations.defaultMessage }))
      .toHaveAttribute('href', `/site/authoring/course/${courseId}/group_configurations`);
  });
});
