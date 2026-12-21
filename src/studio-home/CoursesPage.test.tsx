import { Helmet } from 'react-helmet';
import { getSiteConfig, mergeAppConfig, mergeSiteConfig } from '@openedx/frontend-base';
import { mockWaffleFlags } from '@src/data/apiHooks.mock';
import { useUserPermissions } from '@src/authz/data/apiHooks';

import {
  fireEvent,
  render,
  screen,
  initializeMocks,
  userEvent,
  waitFor,
  within,
} from '@src/testUtils';
import { adminConsoleRole, appId, COURSE_CREATOR_STATES } from '@src/constants';
import studioHomeMock from './__mocks__/studioHomeMock';
import { generateGetStudioCoursesApiResponseV2 } from './factories/mockApiResponses';
import { getStudioHomeApiUrl, getStudioHomeCoursesV2ApiUrl } from './data/api';
import messages from './messages';
import tabMessages from './tabs-section/messages';
import { CoursesPage } from '.';

const {
  studioShortName,
  studioRequestEmail,
} = studioHomeMock;

jest.mock('@src/authz/data/apiHooks', () => ({
  useUserPermissions: jest.fn(),
}));

let axiosMock;
const courseApiLinkV2 = getStudioHomeCoursesV2ApiUrl();

/** Set the result of the scope-less "can view any team" permission check. */
const mockViewTeamPermissions = (data: Record<string, boolean>) => {
  // Mirror production: the query is skipped (data undefined) unless it is enabled.
  jest.mocked(useUserPermissions).mockImplementation((_permissions, enabled = true) => ({
    isLoading: false,
    data: enabled ? data : undefined,
  } as unknown as ReturnType<typeof useUserPermissions>));
};

/** Answer the Studio Home data request with the mock, plus these overrides */
const mockStudioHomeData = (overrides: Record<string, unknown> = {}) => {
  axiosMock.onGet(getStudioHomeApiUrl()).reply(200, { ...studioHomeMock, ...overrides });
};

/** Helper function to get the page's sub-header in the rendered HTML, once the page has loaded */
async function getHeaderElement(): Promise<HTMLElement> {
  const header = await screen.findByRole('banner');
  expect(header.tagName).toEqual('HEADER');
  return header;
}

const renderComponent = () => render(<CoursesPage />, { path: '/home' });

describe('<CoursesPage />', () => {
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

    it('should render the page title', async () => {
      renderComponent();
      // Search only within the header; don't match on the similar text in the body's error message.
      const header = await getHeaderElement();
      expect(within(header).getByText('Courses')).toBeInTheDocument();
    });
  });

  describe('api fetch succeeds', () => {
    beforeEach(async () => {
      const mocks = initializeMocks();
      axiosMock = mocks.axiosMock;
      mockStudioHomeData();
      axiosMock.onGet(courseApiLinkV2).reply(200, generateGetStudioCoursesApiResponseV2());
      mockViewTeamPermissions({});
    });

    it('should render page and page title correctly', async () => {
      renderComponent();
      const header = await getHeaderElement();
      expect(within(header).getByRole('heading', { name: 'Courses' })).toBeInTheDocument();
      // The block the Playwright suite waits for.
      expect(header.closest('.studio-home-sub-header')).not.toBeNull();
    });

    it('sets the document title', async () => {
      renderComponent();
      await getHeaderElement();
      await waitFor(() => expect(Helmet.peek().title).toEqual(`Courses | ${getSiteConfig().siteName}`));
    });

    it('renders one main landmark', async () => {
      renderComponent();
      await getHeaderElement();
      expect(document.querySelectorAll('main')).toHaveLength(1);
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

    it('does not link to the Admin Console: the header has an Admin tab for that', async () => {
      // Turn on everything that could make this page link to the Admin Console.
      mergeAppConfig(appId, { ADMIN_CONSOLE_URL: 'https://admin-console.example.com' });
      mergeSiteConfig({ externalRoutes: [{ role: adminConsoleRole, url: 'https://admin-console.example.com/authz' }] });
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
      mockViewTeamPermissions({ canViewCourseTeam: true, canViewLibraryTeam: true });

      renderComponent();
      const header = await getHeaderElement();
      await screen.findByText(generateGetStudioCoursesApiResponseV2().results.courses[0].displayName);
      expect(within(header).queryByRole('link', { name: 'Roles and permissions' })).not.toBeInTheDocument();
      expect(document.querySelector('a[href*="admin-console.example.com"]')).toBeNull();
    });

    it('does not offer to create a library: the Libraries page does', async () => {
      renderComponent();
      await getHeaderElement();
      await screen.findByText(generateGetStudioCoursesApiResponseV2().results.courses[0].displayName);
      expect(screen.queryByRole('link', { name: messages.addNewLibraryBtnText.defaultMessage })).not
        .toBeInTheDocument();
    });

    it('has no tabs: the header has them', async () => {
      renderComponent();
      await screen.findByText(generateGetStudioCoursesApiResponseV2().results.courses[0].displayName);
      expect(screen.queryByRole('tab')).not.toBeInTheDocument();
      expect(screen.queryByText(tabMessages.librariesTabTitle.defaultMessage)).not.toBeInTheDocument();
      expect(screen.queryByText(tabMessages.taxonomiesTabTitle.defaultMessage)).not.toBeInTheDocument();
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

    it('should render specific course details', async () => {
      renderComponent();

      expect(await screen.findByText(studioHomeMock.courses[0].displayName)).toBeVisible();

      expect(screen.getByText(
        `${studioHomeMock.courses[0].org} / ${studioHomeMock.courses[0].number} / ${studioHomeMock.courses[0].run}`,
      )).toBeVisible();
    });

    it('should render default sections when courses are empty', async () => {
      const data = generateGetStudioCoursesApiResponseV2();
      data.results.courses = [];
      axiosMock.onGet(courseApiLinkV2).reply(200, data);

      renderComponent();

      expect(await screen.findByText(`Are you staff on an existing ${studioShortName} course?`)).toBeInTheDocument();

      expect(screen.getByText(messages.defaultSection_1_Description.defaultMessage)).toBeInTheDocument();

      expect(screen.getByRole('button', { name: messages.defaultSection_2_Title.defaultMessage })).toBeInTheDocument();

      expect(screen.getByText(messages.defaultSection_2_Description.defaultMessage)).toBeInTheDocument();
    });

    it('should render course fetch failure alert', async () => {
      axiosMock.onGet(courseApiLinkV2).reply(404);
      renderComponent();

      expect(await screen.findByText(tabMessages.courseTabErrorMessage.defaultMessage)).toBeVisible();
    });

    it('should render pagination when there are courses', async () => {
      renderComponent();
      const data = generateGetStudioCoursesApiResponseV2();
      const coursesLength = data.results.courses.length;
      const totalItems = data.count;
      const paginationInfoText = `Showing ${coursesLength} of ${totalItems}`;

      expect(await screen.findByText(studioHomeMock.courses[0].displayName)).toBeVisible();

      const pagination = screen.getByRole('navigation');
      const paginationInfo = screen.getByTestId('pagination-info');
      expect(paginationInfo.textContent).toContain(paginationInfoText);
      expect(pagination).toBeVisible();
    });

    it('should load the selected page', async () => {
      const user = userEvent.setup();
      renderComponent();
      await screen.findByText(studioHomeMock.courses[0].displayName);

      await user.click(screen.getByRole('button', { name: /next/i }));

      await waitFor(() => {
        expect(axiosMock.history.get.some(
          (req) => req.url === courseApiLinkV2 && req.params.page === 2,
        )).toBe(true);
      });
    });

    it('should not render pagination when there are not courses', async () => {
      const data = generateGetStudioCoursesApiResponseV2();
      data.results.courses = [];
      axiosMock.onGet(courseApiLinkV2).reply(200, data);
      renderComponent();

      await screen.findByText(`Are you staff on an existing ${studioShortName} course?`);
      const pagination = screen.queryByRole('navigation');
      expect(pagination).not.toBeInTheDocument();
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
      axiosMock.onGet(courseApiLinkV2).reply(() => [200, {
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
      axiosMock.onGet(courseApiLinkV2).reply(200, {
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
      axiosMock.onGet(`${courseApiLinkV2}?org=edX`).reply(200, generateGetStudioCoursesApiResponseV2());
      render(<CoursesPage />, { path: '/home', routerProps: { initialEntries: ['/home?org=edX&unrelated=1'] } });
      await screen.findByText(generateGetStudioCoursesApiResponseV2().results.courses[0].displayName);
      const coursesRequest = axiosMock.history.get.find((req) => req.url?.startsWith(courseApiLinkV2));
      expect(coursesRequest?.url).toEqual(`${courseApiLinkV2}?org=edX`);
    });

    it('shows the course list filters of the URL, and lets them be changed', async () => {
      render(<CoursesPage />, { path: '/home', routerProps: { initialEntries: ['/home?archived_only=true'] } });
      await screen.findByText(generateGetStudioCoursesApiResponseV2().results.courses[0].displayName);
      const coursesRequests = () => axiosMock.history.get.filter((req) => req.url === courseApiLinkV2);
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
        axiosMock.onGet(courseApiLinkV2).reply(200, response);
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
  });
});
