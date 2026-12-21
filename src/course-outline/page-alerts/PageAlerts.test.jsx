import { useCourseUserPermissions, useLibraryViewPermissions } from '@src/authz/hooks';
import {
  act,
  fireEvent,
  initializeMocks,
  render,
  screen,
  waitFor,
} from '@src/testUtils';
import { userEvent } from '@testing-library/user-event';
import PageAlerts from './PageAlerts';
import messages from './messages';
import { API_ERROR_TYPES } from '../constants';

jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  useIntl: () => ({
    formatMessage: (message) => message.defaultMessage,
  }),
}));

const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

let mockNotices = {};
jest.mock('@src/course-outline/data/apiHooks', () => ({
  ...jest.requireActual('@src/course-outline/data/apiHooks'),
  usePasteFileNotices: () => ({ data: mockNotices }),
}));

let mockEntityLinksSummary = [];
jest.mock('../../course-libraries/data/apiHooks', () => ({
  useEntityLinksSummaryByDownstreamContext: () => ({
    data: mockEntityLinksSummary,
    isLoading: false,
  }),
}));

jest.mock('@src/authz/hooks', () => ({
  useCourseUserPermissions: jest.fn(),
  useLibraryViewPermissions: jest.fn(),
}));

const handleDismissNotification = jest.fn();

const pageAlertsData = {
  courseId: 'course-id',
  notificationDismissUrl: '',
  handleDismissNotification: null,
  discussionsSettings: {},
  discussionsIncontextLearnmoreUrl: '',
  deprecatedBlocksInfo: {},
  proctoringErrors: [],
  mfeProctoredExamSettingsUrl: '',
  savingStatus: '',
};

const mockPermissions = (overrides = {}) =>
  jest.mocked(useCourseUserPermissions).mockReturnValue({
    isLoading: false,
    isAuthzEnabled: true,
    canManagePagesAndResources: true,
    canManageAdvancedSettings: true,
    canViewLibraryUpdates: true,
    canManageLibraryUpdates: true,
    ...overrides,
  });

const mockLibraryViewPermissions = (overrides = {}) =>
  jest.mocked(useLibraryViewPermissions).mockReturnValue({
    isLoading: false,
    data: { 'lib:org:lib1': true, ...overrides },
  });

const renderComponent = (props) =>
  render(
    <PageAlerts
      {...pageAlertsData}
      {...props}
    />,
  );

describe('<PageAlerts />', () => {
  beforeEach(() => {
    initializeMocks();
    mockNotices = {};
    mockPermissions();
    mockLibraryViewPermissions();
  });

  it('renders null when no alerts are present', async () => {
    const { container } = renderComponent();
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it('renders configuration alerts', async () => {
    renderComponent({
      ...pageAlertsData,
      notificationDismissUrl: 'some-url',
      handleDismissNotification,
    });

    expect(screen.queryByText(messages.configurationErrorTitle.defaultMessage)).toBeInTheDocument();
    const dismissBtn = screen.queryByText('Dismiss');
    await act(async () => fireEvent.click(dismissBtn));

    expect(handleDismissNotification).toBeCalled();
  });

  it('renders discussion alerts', async () => {
    renderComponent({
      ...pageAlertsData,
      discussionsSettings: {
        providerType: 'openedx',
      },
      discussionsIncontextLearnmoreUrl: 'some-learn-more-url',
    });

    expect(screen.queryByText(messages.discussionNotificationText.defaultMessage)).toBeInTheDocument();
    const learnMoreBtn = screen.queryByText(messages.discussionNotificationLearnMore.defaultMessage);
    expect(learnMoreBtn).toBeInTheDocument();
    expect(learnMoreBtn).toHaveAttribute('href', 'some-learn-more-url');

    const dismissBtn = screen.queryByText('Dismiss');
    fireEvent.click(dismissBtn);
    const discussionAlertDismissKey = `discussionAlertDismissed-${pageAlertsData.courseId}`;
    expect(localStorage.getItem(discussionAlertDismissKey)).toBe('true');
  });

  it('renders deprecation warning alerts', async () => {
    renderComponent({
      ...pageAlertsData,
      deprecatedBlocksInfo: {
        blocks: [
          ['/container/block-v1:org+course+run+type@vertical+block@unit1', 'block1'],
          ['url2'],
        ],
        deprecatedEnabledBlockTypes: ['lti', 'video'],
        advanceSettingsUrl: '/settings/advanced/course-id',
      },
    });

    expect(screen.queryByText(messages.deprecationWarningTitle.defaultMessage)).toBeInTheDocument();
    expect(screen.queryByText(messages.deprecationWarningBlocksText.defaultMessage)).toBeInTheDocument();
    // The legacy Studio unit path links to this app's unit page.
    expect(screen.queryByText('block1')).toHaveAttribute(
      'href',
      '/course/course-id/container/block-v1:org+course+run+type@vertical+block@unit1',
    );
    expect(screen.queryByText(messages.deprecatedComponentName.defaultMessage)).toHaveAttribute('href', 'url2');

    const feedbackLink = screen.queryByText(messages.advancedSettingLinkText.defaultMessage);
    expect(feedbackLink).toBeInTheDocument();
    expect(feedbackLink).toHaveAttribute('href', '/course/course-id/settings/advanced');
    expect(feedbackLink).toHaveAttribute('target', '_blank');
    expect(screen.queryByText('lti')).toBeInTheDocument();
    expect(screen.queryByText('video')).toBeInTheDocument();
  });

  it('renders proctoring alerts with mfe settings link', async () => {
    renderComponent({
      ...pageAlertsData,
      mfeProctoredExamSettingsUrl: '/course/course-id/pages-and-resources/proctoring/settings',
      proctoringErrors: [
        { key: '1', model: { displayName: 'error 1' }, message: 'message 1' },
        { key: '2', model: { displayName: 'error 2' }, message: 'message 2' },
      ],
    });

    expect(screen.queryByText('error 1')).toBeInTheDocument();
    expect(screen.queryByText('error 2')).toBeInTheDocument();
    expect(screen.queryByText('message 1')).toBeInTheDocument();
    expect(screen.queryByText('message 2')).toBeInTheDocument();
    expect(screen.queryByText(messages.proctoredSettingsLinkText.defaultMessage)).toHaveAttribute(
      'href',
      '/course/course-id/pages-and-resources/proctoring/settings',
    );
  });

  it('does not render the mfe settings link when the user cannot manage pages and resources', async () => {
    mockPermissions({ canManagePagesAndResources: false });
    renderComponent({
      ...pageAlertsData,
      mfeProctoredExamSettingsUrl: 'mfe-url',
      proctoringErrors: [
        { key: '1', model: { displayName: 'error 1' }, message: 'message 1' },
      ],
    });

    expect(screen.queryByText('error 1')).toBeInTheDocument();
    expect(screen.queryByText('message 1')).toBeInTheDocument();
    expect(screen.queryByText(messages.proctoredSettingsLinkText.defaultMessage)).not.toBeInTheDocument();
  });

  it('renders proctoring alerts without mfe settings link', async () => {
    renderComponent({
      ...pageAlertsData,
      proctoringErrors: [
        { key: '1', model: { displayName: 'error 1' }, message: 'message 1' },
        { key: '2', model: { displayName: 'error 2' }, message: 'message 2' },
      ],
    });

    expect(screen.queryByText('error 1')).toBeInTheDocument();
    expect(screen.queryByText('error 2')).toBeInTheDocument();
    expect(screen.queryByText('message 1')).toBeInTheDocument();
    expect(screen.queryByText('message 2')).toBeInTheDocument();
    const advancedSettingsLink = screen.queryByText(messages.advancedSettingLinkText.defaultMessage);
    expect(advancedSettingsLink).toHaveAttribute('href', '/course/course-id/settings/advanced');
    expect(advancedSettingsLink).toHaveAttribute('target', '_blank');
  });

  it('does not render the advanced settings link when the user cannot manage advanced settings', async () => {
    mockPermissions({ canManageAdvancedSettings: false });
    renderComponent({
      ...pageAlertsData,
      proctoringErrors: [
        { key: '1', model: { displayName: 'error 1' }, message: 'message 1' },
      ],
    });

    expect(screen.queryByText('error 1')).toBeInTheDocument();
    expect(screen.queryByText('message 1')).toBeInTheDocument();
    expect(screen.queryByText(messages.advancedSettingLinkText.defaultMessage)).not.toBeInTheDocument();
  });

  it('renders new & error files alert', async () => {
    mockNotices = {
      newFiles: ['periodic-table.css'],
      conflictingFiles: [],
      errorFiles: ['error.css'],
    };
    renderComponent();
    expect(screen.queryByText(messages.newFileAlertTitle.defaultMessage)).toBeInTheDocument();
    expect(screen.queryByText(messages.errorFileAlertTitle.defaultMessage)).toBeInTheDocument();
    expect(screen.queryByText(messages.newFileAlertAction.defaultMessage)).toHaveAttribute(
      'href',
      '/course/course-id/assets/',
    );
  });

  it('renders conflicting files alert', async () => {
    mockNotices = {
      newFiles: [],
      conflictingFiles: ['some.css', 'some.js'],
      errorFiles: [],
    };
    renderComponent();
    expect(screen.queryByText(messages.conflictingFileAlertTitle.defaultMessage)).toBeInTheDocument();
    expect(screen.queryByText(messages.newFileAlertAction.defaultMessage)).toHaveAttribute(
      'href',
      '/course/course-id/assets/',
    );
  });

  it('renders api error alerts', async () => {
    renderComponent({
      ...pageAlertsData,
      errors: {
        outlineIndexApi: { data: 'some error', status: 400, type: API_ERROR_TYPES.serverError },
        courseLaunchApi: { type: API_ERROR_TYPES.networkError },
        reindexApi: { type: API_ERROR_TYPES.unknown, data: 'some unknown error' },
      },
    });
    expect(screen.queryByText(messages.networkErrorAlert.defaultMessage)).toBeInTheDocument();
    expect(screen.queryByText(messages.serverErrorAlert.defaultMessage)).toBeInTheDocument();
    expect(screen.queryByText('some error')).toBeInTheDocument();
    expect(screen.queryByText('some unknown error')).toBeInTheDocument();
  });

  it('renders forbidden api error alerts', async () => {
    renderComponent({
      ...pageAlertsData,
      errors: {
        outlineIndexApi: {
          data: 'some error',
          status: 403,
          type: API_ERROR_TYPES.forbidden,
          dismissable: false,
        },
      },
    });
    expect(screen.queryByText(messages.forbiddenAlert.defaultMessage)).toBeInTheDocument();
    expect(screen.queryByText(messages.forbiddenAlertBody.defaultMessage)).toBeInTheDocument();
  });

  it('renders api error alerts when status is not 403', async () => {
    renderComponent({
      ...pageAlertsData,
      errors: {
        outlineIndexApi: {
          data: 'some error',
          status: 500,
          type: API_ERROR_TYPES.serverError,
          dismissable: true,
        },
      },
    });
    expect(screen.queryByText('some error')).toBeInTheDocument();
  });

  it('renders out of sync alert with the manage message', async () => {
    mockEntityLinksSummary = [{
      upstreamContextKey: 'lib:org:lib1',
      readyToSyncCount: 7,
      lastPublishedAt: '2025-05-01T22:20:44.989042Z',
    }];
    renderComponent();
    expect(
      await screen.findByText(
        '7 library components are out of sync. Review updates to accept or ignore changes',
      ),
    ).toBeInTheDocument();
  });

  it('renders out of sync alert with the read only message when user cannot manage library updates', async () => {
    mockEntityLinksSummary = [{
      upstreamContextKey: 'lib:org:lib1',
      readyToSyncCount: 7,
      lastPublishedAt: '2025-05-01T22:20:44.989042Z',
    }];
    mockPermissions({ canManageLibraryUpdates: false });
    renderComponent();
    expect(
      await screen.findByText(
        '7 library components are out of sync. Review updates to see what changed',
      ),
    ).toBeInTheDocument();
  });

  it('does not render out of sync alert while permissions are loading', async () => {
    mockEntityLinksSummary = [{
      upstreamContextKey: 'lib:org:lib1',
      readyToSyncCount: 7,
      lastPublishedAt: '2025-05-01T22:20:44.989042Z',
    }];
    mockPermissions({ isLoading: true, canManageLibraryUpdates: false });
    renderComponent();
    expect(screen.queryByText(/library components are out of sync/)).not.toBeInTheDocument();
  });

  it('navigates to the libraries review tab from the out of sync alert', async () => {
    mockEntityLinksSummary = [{
      upstreamContextKey: 'lib:org:lib1',
      readyToSyncCount: 7,
      lastPublishedAt: '2025-05-01T22:20:44.989042Z',
    }];
    const user = userEvent.setup();
    renderComponent();
    await user.click(await screen.findByRole('button', { name: 'Review' }));
    expect(mockNavigate).toHaveBeenCalledWith('/course/course-id/libraries?tab=review');
  });

  it('renders the restricted out of sync alert without Review when user cannot view the source library', async () => {
    mockEntityLinksSummary = [{
      upstreamContextKey: 'lib:org:lib1',
      readyToSyncCount: 7,
      lastPublishedAt: '2025-05-01T22:20:44.989042Z',
    }];
    mockLibraryViewPermissions({ 'lib:org:lib1': false });
    renderComponent();
    expect(
      await screen.findByText(
        '7 library components are out of sync. The course will keep its current content until someone '
          + 'authorized accepts the updates.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Review' })).not.toBeInTheDocument();
    expect(useLibraryViewPermissions).toHaveBeenCalledWith(['lib:org:lib1']);
  });

  it('keeps Review when user can view at least one library with updates', async () => {
    mockEntityLinksSummary = [
      { upstreamContextKey: 'lib:org:lib1', readyToSyncCount: 2, lastPublishedAt: '2025-05-01T22:20:44.989042Z' },
      { upstreamContextKey: 'lib:org:lib2', readyToSyncCount: 5, lastPublishedAt: '2025-05-01T22:20:44.989042Z' },
    ];
    mockLibraryViewPermissions({ 'lib:org:lib1': false, 'lib:org:lib2': true });
    renderComponent();
    expect(await screen.findByRole('button', { name: 'Review' })).toBeInTheDocument();
  });

  it('does not render out of sync alert while library permissions are loading', async () => {
    mockEntityLinksSummary = [{
      upstreamContextKey: 'lib:org:lib1',
      readyToSyncCount: 7,
      lastPublishedAt: '2025-05-01T22:20:44.989042Z',
    }];
    jest.mocked(useLibraryViewPermissions).mockReturnValue({ isLoading: true, data: undefined });
    renderComponent();
    expect(screen.queryByText(/library components are out of sync/)).not.toBeInTheDocument();
  });

  it('renders the restricted out of sync alert without Review when user cannot view library updates', async () => {
    mockEntityLinksSummary = [{
      upstreamContextKey: 'lib:org:lib1',
      readyToSyncCount: 1,
      lastPublishedAt: '2025-05-01T22:20:44.989042Z',
    }];
    mockPermissions({ canViewLibraryUpdates: false, canManageLibraryUpdates: false });
    renderComponent();
    expect(
      await screen.findByText(
        '1 library component is out of sync. The course will keep its current content until someone '
          + 'authorized accepts the updates.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Review' })).not.toBeInTheDocument();
  });
});
