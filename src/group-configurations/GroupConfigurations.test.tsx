import { getSiteConfig } from '@openedx/frontend-base';
import { Helmet } from 'react-helmet';
import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import { useCourseUserPermissions } from '@src/authz/hooks';
import { getCourseDetailsUrl } from '@src/data/api';
import {
  defaultUser,
  initializeMocks,
  render,
  screen,
  waitFor,
  within,
} from '@src/testUtils';
import { getContentStoreApiUrl } from './data/api';
import { groupConfigurationResponseMock } from './__mocks__';
import messages from './messages';
import experimentMessages from './experiment-configurations-section/messages';
import contentGroupsMessages from './content-groups-section/messages';
import GroupConfigurations from '.';

let axiosMock;
const courseId = 'course-v1:org+101+101';
const enrollmentTrackGroups = groupConfigurationResponseMock.allGroupConfigurations[0];
const contentGroups = groupConfigurationResponseMock.allGroupConfigurations[1];
const teamGroups = groupConfigurationResponseMock.allGroupConfigurations[2];

jest.mock('@src/authz/hooks', () => ({
  useCourseUserPermissions: jest.fn(),
}));

const mockPermissions = (overrides = {}) =>
  jest.mocked(useCourseUserPermissions).mockReturnValue({
    isLoading: false,
    isAuthzEnabled: true,
    canViewGroupConfigurations: true,
    canManageGroupConfigurations: true,
    ...overrides,
  } as ReturnType<typeof useCourseUserPermissions>);

const renderComponent = () =>
  render(
    <CourseAuthoringProvider courseId={courseId}>
      <GroupConfigurations />
    </CourseAuthoringProvider>,
  );

describe('<GroupConfigurations />', () => {
  beforeEach(async () => {
    const mocks = initializeMocks();
    axiosMock = mocks.axiosMock;
    axiosMock
      .onGet(getContentStoreApiUrl(courseId))
      .reply(200, groupConfigurationResponseMock);
    mockPermissions();
  });

  it('shows PermissionDeniedAlert when user lacks view group configurations permission', async () => {
    mockPermissions({ canViewGroupConfigurations: false, canManageGroupConfigurations: false });
    renderComponent();
    expect(await screen.findByTestId('permissionDeniedAlert')).toBeInTheDocument();
    expect(screen.queryByText(messages.headingSubtitle.defaultMessage)).not.toBeInTheDocument();
  });

  it('wraps the permission denied alert in the page\'s one main landmark', async () => {
    mockPermissions({ canViewGroupConfigurations: false, canManageGroupConfigurations: false });
    renderComponent();
    const alert = await screen.findByTestId('permissionDeniedAlert');
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('main')).toContainElement(alert);
  });

  it('sets the page title through Helmet', async () => {
    renderComponent();
    expect(await screen.findByText(messages.headingSubtitle.defaultMessage)).toBeInTheDocument();
    expect(Helmet.peek().title).toContain(`${messages.headingTitle.defaultMessage} | `);
  });

  it('sets the page title and renders the whole page as its one main landmark', async () => {
    axiosMock
      .onGet(getCourseDetailsUrl(courseId, defaultUser.username))
      .reply(200, { course_id: courseId, name: 'Demonstration Course' });
    renderComponent();

    const mainContent = await screen.findByTestId('group-configurations-main-content-wrapper');
    await waitFor(() => {
      expect(Helmet.peek().title)
        .toEqual(`Group configurations | Demonstration Course | ${getSiteConfig().siteName}`);
    });
    expect(screen.getAllByRole('main')).toHaveLength(1);
    const main = screen.getByRole('main');
    expect(main).toContainElement(screen.getAllByText(messages.headingTitle.defaultMessage)[0]);
    expect(main).toContainElement(mainContent);
    expect(main).toContainElement(document.querySelector<HTMLElement>('.help-sidebar'));
  });

  it('shows the loading spinner in the page\'s one main landmark', async () => {
    // A request that never answers keeps the page loading.
    axiosMock.onGet(getContentStoreApiUrl(courseId)).reply(() => new Promise(() => {}));
    renderComponent();
    const spinner = await screen.findByRole('status');
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('main')).toContainElement(spinner);
  });

  it('renders component correctly', async () => {
    renderComponent();

    const mainContent = await screen.findByTestId('group-configurations-main-content-wrapper');
    const groupConfigurationsTitle = screen.getAllByText(messages.headingTitle.defaultMessage)[0];

    expect(groupConfigurationsTitle).toBeInTheDocument();
    expect(
      screen.getByText(messages.headingSubtitle.defaultMessage),
    ).toBeInTheDocument();
    expect(
      within(mainContent).getByText(contentGroupsMessages.addNewGroup.defaultMessage),
    ).toBeInTheDocument();
    expect(
      within(mainContent).getByText(experimentMessages.addNewGroup.defaultMessage),
    ).toBeInTheDocument();
    expect(
      within(mainContent).getByText(experimentMessages.title.defaultMessage),
    ).toBeInTheDocument();
    expect(screen.getByText(contentGroups.name)).toBeInTheDocument();
    expect(screen.getByText(enrollmentTrackGroups.name)).toBeInTheDocument();
    expect(screen.getByText(teamGroups.name)).toBeInTheDocument();
  });

  it('hides every action button when the user can view but not manage group configurations', async () => {
    mockPermissions({ canManageGroupConfigurations: false });
    renderComponent();

    const mainContent = await screen.findByTestId('group-configurations-main-content-wrapper');

    expect(within(mainContent).getByText(contentGroups.name)).toBeInTheDocument();
    expect(
      within(mainContent).queryByText(contentGroupsMessages.addNewGroup.defaultMessage),
    ).not.toBeInTheDocument();
    expect(
      within(mainContent).queryByText(experimentMessages.addNewGroup.defaultMessage),
    ).not.toBeInTheDocument();
    expect(within(mainContent).queryAllByTestId('content-group-card-header-edit')).toHaveLength(0);
    expect(within(mainContent).queryAllByTestId('content-group-card-header-delete')).toHaveLength(0);
    expect(within(mainContent).queryAllByTestId('configuration-card-header-edit')).toHaveLength(0);
    expect(within(mainContent).queryAllByTestId('configuration-card-header-delete')).toHaveLength(0);
  });

  it('does not render an empty section for enrollment track groups if it is empty', async () => {
    const shouldNotShowEnrollmentTrackResponse = {
      ...groupConfigurationResponseMock,
      shouldShowEnrollmentTrack: false,
    };
    axiosMock
      .onGet(getContentStoreApiUrl(courseId))
      .reply(200, shouldNotShowEnrollmentTrackResponse);

    renderComponent();

    await screen.findByTestId('group-configurations-main-content-wrapper');
    expect(
      screen.queryByTestId('group-configurations-empty-placeholder'),
    ).not.toBeInTheDocument();
  });

  it('does not show a connection error when the request fails with a non-403 status', async () => {
    axiosMock
      .onGet(getContentStoreApiUrl(courseId))
      .reply(404);

    renderComponent();

    await screen.findByTestId('group-configurations-main-content-wrapper');
    expect(screen.queryByTestId('connectionErrorAlert')).not.toBeInTheDocument();
  });

  it('displays a connection error alert when API responds with 403', async () => {
    axiosMock
      .onGet(getContentStoreApiUrl(courseId))
      .reply(403);

    renderComponent();

    expect(await screen.findByTestId('connectionErrorAlert')).toBeInTheDocument();
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('main')).toContainElement(screen.getByTestId('connectionErrorAlert'));
  });
});
