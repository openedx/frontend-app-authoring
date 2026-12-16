import { mergeAppConfig, getSiteConfig } from '@openedx/frontend-base';
import { mockWaffleFlags } from '@src/data/apiHooks.mock';
import { useUserPermissions } from '@src/authz/data/apiHooks';

import {
  fireEvent,
  render,
  screen,
  initializeMocks,
  waitFor,
  within,
} from '@src/testUtils';
import { COURSE_CREATOR_STATES } from '../constants';
import studioHomeMock from './__mocks__/studioHomeMock';
import { generateGetStudioCoursesApiResponseV2 } from './factories/mockApiResponses';
import { getStudioHomeApiUrl, getStudioHomeCoursesV2ApiUrl } from './data/api';
import { appId } from '@src/constants';
import { StudioHome } from '.';

const {
  studioShortName,
  studioRequestEmail,
} = studioHomeMock;

jest.mock('@src/authz/data/apiHooks', () => ({
  useUserPermissions: jest.fn(),
}));

let axiosMock;

/** Set the result of the scope-less "can view any team" permission check. */
const mockViewTeamPermissions = (data: Record<string, boolean>) => {
  // Mirror production: the query is skipped (data undefined) unless it is enabled,
  // which happens only when authz is on and the admin console URL is configured.
  jest.mocked(useUserPermissions).mockImplementation((_permissions, enabled = true) => ({
    isLoading: false,
    data: enabled ? data : undefined,
  } as unknown as ReturnType<typeof useUserPermissions>));
};

/** Answer the Studio Home data request with the mock, plus these overrides */
const mockStudioHomeData = (overrides: Record<string, unknown> = {}) => {
  axiosMock.onGet(getStudioHomeApiUrl()).reply(200, { ...studioHomeMock, ...overrides });
};

/** Helper function to get the Studio header in the rendered HTML, once the page has loaded */
async function getHeaderElement(): Promise<HTMLElement> {
  const header = await screen.findByRole('banner');
  expect(header.tagName).toEqual('HEADER');
  return header;
}

const renderComponent = () => render(<StudioHome />, { path: '/home' });

describe('<StudioHome />', () => {
  describe('api fetch fails', () => {
    beforeEach(async () => {
      const mocks = initializeMocks();
      axiosMock = mocks.axiosMock;
      axiosMock.onGet(getStudioHomeApiUrl()).reply(404);
      mockViewTeamPermissions({});
    });

    it('should render fetch error', async () => {
      renderComponent();
      expect(await screen.findByText('Failed to load Studio home. Please try again later.')).toBeInTheDocument();
    });

    it('should render Studio home title', async () => {
      renderComponent();
      // Search only within the header; don't match on the similar text in the body's error message.
      const header = await getHeaderElement();
      expect(within(header).getByText('Studio home')).toBeInTheDocument();
    });
  });

  describe('api fetch succeeds', () => {
    beforeEach(async () => {
      const mocks = initializeMocks();
      axiosMock = mocks.axiosMock;
      mockStudioHomeData();
      axiosMock.onGet(getStudioHomeCoursesV2ApiUrl()).reply(200, generateGetStudioCoursesApiResponseV2());
      mockViewTeamPermissions({});
    });

    it('should render page and page title correctly', async () => {
      renderComponent();
      const header = await getHeaderElement();
      expect(within(header).getByText(`${studioShortName} home`)).toBeInTheDocument();
    });

    it('should render "email staff" header button for users without create permission', async () => {
      mockStudioHomeData({ courseCreatorStatus: COURSE_CREATOR_STATES.disallowedForThisSite });

      renderComponent();
      const header = await getHeaderElement();
      const link = within(header).getByRole('link', { name: 'Email staff to create course' });
      expect(link).toHaveAttribute('href', `mailto:${studioRequestEmail}`);
    });

    it('should render create new course button for users with create permission', async () => {
      mockStudioHomeData({ courseCreatorStatus: COURSE_CREATOR_STATES.granted });

      renderComponent();
      const header = await getHeaderElement();
      within(header).getByRole('button', { name: 'New course' }); // will error if not found
    });

    it.each([
      ['course', { canViewCourseTeam: true, canViewLibraryTeam: false }],
      ['library', { canViewCourseTeam: false, canViewLibraryTeam: true }],
    ])('should render roles and permissions button when authz is enabled and the user can view a %s team', async (
      _team,
      permissions,
    ) => {
      // FB-TODO(studio-home): resolve the adminConsole route role instead of ADMIN_CONSOLE_URL
      mergeAppConfig(appId, {
        ADMIN_CONSOLE_URL: 'https://admin-console.example.com',
      });
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
      mockViewTeamPermissions(permissions);

      renderComponent();
      const header = await getHeaderElement();
      const rolesButton = within(header).getByRole('link', { name: 'Roles and permissions' });
      expect(rolesButton).toHaveAttribute('href', 'https://admin-console.example.com/authz');
    });

    it('should not render roles and permissions button when authz is enabled but the user cannot manage any team', async () => {
      // FB-TODO(studio-home): resolve the adminConsole route role instead of ADMIN_CONSOLE_URL
      mergeAppConfig(appId, {
        ADMIN_CONSOLE_URL: 'https://admin-console.example.com',
      });
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
      mockViewTeamPermissions({ canViewCourseTeam: false, canViewLibraryTeam: false });

      renderComponent();
      const header = await getHeaderElement();
      expect(within(header).queryByRole('link', { name: 'Roles and permissions' })).not.toBeInTheDocument();
    });

    it('should not render roles and permissions button when authz is disabled', async () => {
      // FB-TODO(studio-home): resolve the adminConsole route role instead of ADMIN_CONSOLE_URL
      mergeAppConfig(appId, {
        ADMIN_CONSOLE_URL: 'https://admin-console.example.com',
      });
      mockWaffleFlags({ enableAuthzCourseAuthoring: false });
      mockViewTeamPermissions({ canViewCourseTeam: true, canViewLibraryTeam: true });

      renderComponent();
      const header = await getHeaderElement();
      expect(within(header).queryByRole('link', { name: 'Roles and permissions' })).not.toBeInTheDocument();
    });

    it('should show verify email layout if user inactive', async () => {
      mockStudioHomeData({ userIsActive: false });

      renderComponent();
      await screen.findByText('Thanks for signing up, abc123!', { exact: false }); // will error if not found
    });

    it('shows the spinner before the query is complete', async () => {
      axiosMock.onGet(getStudioHomeApiUrl()).reply(() => new Promise(() => {}));

      renderComponent();
      const spinner = screen.getByRole('status');
      expect(spinner.textContent).toEqual('Loading...');
    });

    describe('render new library button', () => {
      it('should not render new library button when libraries-v2 disabled', async () => {
        mockStudioHomeData({
          courseCreatorStatus: COURSE_CREATOR_STATES.granted,
          librariesV2Enabled: false,
        });

        renderComponent();
        await getHeaderElement();
        expect(screen.queryByRole('link', { name: 'New library' })).not.toBeInTheDocument();
      });

      it('should render a link to the library authoring page when libraries-v2 enabled', async () => {
        renderComponent();
        const createNewLibraryButton = await screen.findByRole('link', { name: 'New library' });
        expect(createNewLibraryButton).toHaveAttribute('href', '/library/create');
      });
    });

    it('does not render new library button when showNewLibraryV2Button is False', async () => {
      mockStudioHomeData({ showNewLibraryV2Button: false });
      renderComponent();
      await getHeaderElement();
      expect(screen.queryByRole('link', { name: 'New library' })).not.toBeInTheDocument();
    });

    it('should render "create new course" container', async () => {
      mockStudioHomeData({ courseCreatorStatus: COURSE_CREATOR_STATES.granted });

      const newCourseContainerText = 'Create a new course';
      renderComponent();

      const createNewCourseButton = await screen.findByRole('button', { name: 'New course' });
      expect(screen.queryByText(newCourseContainerText)).not.toBeInTheDocument();
      fireEvent.click(createNewCourseButton);
      expect(screen.queryByText(newCourseContainerText)).toBeInTheDocument();
    });

    it('should hide "create new course" container', async () => {
      mockStudioHomeData({ courseCreatorStatus: COURSE_CREATOR_STATES.granted });

      const newCourseContainerText = 'Create a new course';
      renderComponent();

      const createNewCourseButton = await screen.findByRole('button', { name: 'New course' });
      fireEvent.click(createNewCourseButton);
      expect(screen.queryByText(newCourseContainerText)).toBeInTheDocument();

      const cancelButton = screen.getByRole('button', { name: 'Cancel' });
      fireEvent.click(cancelButton);
      expect(screen.queryByText(newCourseContainerText)).not.toBeInTheDocument();
    });

    it('shows the course list', async () => {
      renderComponent();
      const { courses } = generateGetStudioCoursesApiResponseV2().results;
      expect(await screen.findByText(courses[0].displayName)).toBeInTheDocument();
    });

    it('shows the reruns in progress, and dismisses a failed one', async () => {
      const coursesResponse = generateGetStudioCoursesApiResponseV2();
      const inProcessCourse = {
        displayName: 'Rerun in progress',
        courseKey: 'course-v1:edX+Rerun+2024',
        org: 'edX',
        number: 'Rerun',
        run: '2024',
        isFailed: false,
        isInProgress: true,
        dismissLink: '/course_notifications/1',
      };
      const failedCourse = {
        ...inProcessCourse,
        displayName: 'Failed rerun',
        courseKey: 'course-v1:edX+Failed+2024',
        isFailed: true,
        isInProgress: false,
        dismissLink: '/course_notifications/2',
      };
      let dismissed = false;
      axiosMock.onGet(getStudioHomeCoursesV2ApiUrl()).reply(() => [200, {
        ...coursesResponse,
        results: {
          ...coursesResponse.results,
          inProcessCourseActions: dismissed ? [inProcessCourse] : [inProcessCourse, failedCourse],
        },
      }]);
      axiosMock.onDelete(/course_notifications\/2/).reply(() => {
        dismissed = true;
        return [200, {}];
      });

      renderComponent();
      expect(await screen.findByTestId('processing-courses-title')).toBeInTheDocument();
      expect(screen.getByText('Rerun in progress')).toBeInTheDocument();
      expect(await screen.findByText('Failed rerun')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));

      await waitFor(() => expect(screen.queryByText('Failed rerun')).not.toBeInTheDocument());
      expect(axiosMock.history.delete.length).toEqual(1);
      expect(screen.getByText('Rerun in progress')).toBeInTheDocument();
    });

    it('does not show the reruns in progress if reruns are not allowed', async () => {
      mockStudioHomeData({ allowCourseReruns: false });
      const coursesResponse = generateGetStudioCoursesApiResponseV2();
      axiosMock.onGet(getStudioHomeCoursesV2ApiUrl()).reply(200, {
        ...coursesResponse,
        results: {
          ...coursesResponse.results,
          inProcessCourseActions: [{
            displayName: 'Rerun in progress',
            courseKey: 'course-v1:edX+Rerun+2024',
            org: 'edX',
            number: 'Rerun',
            run: '2024',
            isFailed: false,
            isInProgress: true,
            dismissLink: '/course_notifications/1',
          }],
        },
      });

      renderComponent();
      await screen.findByText(coursesResponse.results.courses[0].displayName);
      expect(screen.queryByText('Rerun in progress')).not.toBeInTheDocument();
    });

    it('filters the course list by the organization in the URL', async () => {
      axiosMock.onGet(`${getStudioHomeCoursesV2ApiUrl()}?org=edX`).reply(200, generateGetStudioCoursesApiResponseV2());
      render(<StudioHome />, { path: '/home', routerProps: { initialEntries: ['/home?org=edX&unrelated=1'] } });
      await screen.findByText(generateGetStudioCoursesApiResponseV2().results.courses[0].displayName);
      const coursesRequest = axiosMock.history.get.find((req) => req.url?.startsWith(getStudioHomeCoursesV2ApiUrl()));
      expect(coursesRequest?.url).toEqual(`${getStudioHomeCoursesV2ApiUrl()}?org=edX`);
    });

    it('shows the course list filters of the URL, and lets them be changed', async () => {
      render(<StudioHome />, { path: '/home', routerProps: { initialEntries: ['/home?archived_only=true'] } });
      await screen.findByText(generateGetStudioCoursesApiResponseV2().results.courses[0].displayName);
      const coursesRequests = () => axiosMock.history.get.filter((req) => req.url === getStudioHomeCoursesV2ApiUrl());
      expect(coursesRequests()[0].params).toEqual(expect.objectContaining({ archived_only: true }));

      const typeMenu = screen.getByTestId('dropdown-toggle-course-type-menu');
      expect(typeMenu).toHaveTextContent('Archived');
      fireEvent.click(typeMenu);
      fireEvent.click(screen.getByTestId('item-menu-all-courses'));

      expect(typeMenu).toHaveTextContent('All courses');
      await waitFor(() => expect(coursesRequests().at(-1).params.archived_only).toBeUndefined());
    });

    describe('contact administrator card', () => {
      const adminCardTitleText = 'Are you staff on an existing Studio course?';
      const emptyCourseList = () => {
        const response = generateGetStudioCoursesApiResponseV2();
        response.results.courses = [];
        axiosMock.onGet(getStudioHomeCoursesV2ApiUrl()).reply(200, response);
      };

      it('should show the "contact administrator" card with no "add course" buttons', async () => {
        emptyCourseList();
        mockStudioHomeData({ courseCreatorStatus: COURSE_CREATOR_STATES.pending });
        renderComponent();
        const administratorCardTitle = await screen.findByText(adminCardTitleText);
        expect(administratorCardTitle).toBeVisible();
        expect(screen.queryByText('Create your first course')).not.toBeInTheDocument();
      });

      it('should show contact administrator card with add course buttons', async () => {
        emptyCourseList();
        mockStudioHomeData({ courseCreatorStatus: COURSE_CREATOR_STATES.granted });
        renderComponent();
        const administratorCardTitle = await screen.findByText(adminCardTitleText);
        expect(administratorCardTitle).toBeVisible();
        const addCourseButton = screen.getByTestId('contact-admin-create-course');
        expect(addCourseButton).toBeVisible();
        fireEvent.click(addCourseButton);
        expect(screen.getByTestId('create-course-form')).toBeVisible();
      });
    });

    it('should show footer', async () => {
      renderComponent();
      expect(await screen.findByText('Looking for help with Studio?')).toBeInTheDocument();
      expect(screen.getByText('LMS')).toHaveAttribute('href', getSiteConfig().lmsBaseUrl);
    });
  });
});
