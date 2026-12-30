import { Link, useLocation } from 'react-router-dom';

import {
  initializeMocks,
  render,
  screen,
  userEvent,
  waitFor,
} from '@src/testUtils';
import { COURSE_CREATOR_STATES } from '@src/constants';
import studioHomeMock from '@src/studio-home/__mocks__/studioHomeMock';
import { getStudioHomeApiUrl, getStudioHomeCoursesV2ApiUrl } from '@src/studio-home/data/api';
import { studioHomeQueryKeys } from '@src/studio-home/data/apiHooks';
import messages from '@src/generic/card-item/messages';
import { CourseListProvider } from '@src/generic/course-list';

import { CoursesList } from '.';

const onClickNewCourse = jest.fn();
const coursesUrl = getStudioHomeCoursesV2ApiUrl();

let axiosMock;
let queryClient;

/** A course list response, like the API sends it (snake_case) */
const coursesResponse = (courses: object[] = studioHomeMock.courses, extraResults = {}) => ({
  count: courses.length,
  num_pages: 1,
  results: { courses, in_process_course_actions: [], ...extraResults },
});

const renderComponent = (overrideProps = {}) =>
  render(
    <CourseListProvider>
      <CoursesList
        showNewCourseContainer
        onClickNewCourse={onClickNewCourse}
        {...overrideProps}
      />
    </CourseListProvider>,
  );

/** The `params` of the course list requests made so far */
const coursesRequestParams = () =>
  axiosMock.history.get
    .filter((req) => req.url === coursesUrl)
    .map((req) => req.params);

describe('<CoursesTab />', () => {
  beforeEach(() => {
    const mocks = initializeMocks();
    axiosMock = mocks.axiosMock;
    queryClient = mocks.queryClient;
    axiosMock.onGet(getStudioHomeApiUrl()).reply(200, studioHomeMock);
    axiosMock.onGet(coursesUrl).reply(200, coursesResponse());
  });

  it('should render correctly', async () => {
    renderComponent();
    expect(await screen.findByText(studioHomeMock.courses[0].displayName)).toBeInTheDocument();
    expect(screen.getByTestId('pagination-info')).toHaveTextContent('Showing 2 of 2');
    expect(screen.getByTestId('dropdown-toggle-course-type-menu')).toBeInTheDocument();
    expect(screen.getByTestId('dropdown-toggle-courses-order-menu')).toBeInTheDocument();
    expect(screen.getByTestId('input-filter-courses-search')).toBeInTheDocument();
    expect(coursesRequestParams()[0]).toEqual({
      page: 1,
      page_size: 10,
      search: '',
      order: 'display_name',
    });
  });

  it('should render loading spinner while the course list loads', () => {
    axiosMock.onGet(coursesUrl).reply(() => new Promise(() => {}));
    renderComponent();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('should render an error message when something went wrong', async () => {
    axiosMock.onGet(coursesUrl).reply(500);
    renderComponent();
    expect(await screen.findByTestId('error-failed-message')).toBeInTheDocument();
  });

  it('should filter by course type, show "not found", then reset the filters', async () => {
    const user = userEvent.setup();
    axiosMock.onGet(coursesUrl).reply((config) => [
      200,
      config.params.archived_only ? coursesResponse([]) : coursesResponse(),
    ]);
    renderComponent();
    await screen.findByText(studioHomeMock.courses[0].displayName);

    await user.click(screen.getByTestId('dropdown-toggle-course-type-menu'));
    await user.click(screen.getByTestId('item-menu-archived-courses'));

    expect(await screen.findByTestId('courses-not-found-alert')).toBeInTheDocument();
    expect(coursesRequestParams()).toContainEqual(expect.objectContaining({ archived_only: true, page: 1 }));

    await user.click(screen.getByRole('button', { name: /clear filters/i }));

    expect(await screen.findByText(studioHomeMock.courses[0].displayName)).toBeInTheDocument();
    expect(screen.queryByTestId('courses-not-found-alert')).not.toBeInTheDocument();
  });

  it('should empty the search box and reset the menus when the filters are cleared', async () => {
    const user = userEvent.setup();
    axiosMock.onGet(coursesUrl).reply((config) => [
      200,
      config.params.search ? coursesResponse([]) : coursesResponse(),
    ]);
    renderComponent();
    await screen.findByText(studioHomeMock.courses[0].displayName);
    const typeMenu = screen.getByTestId('dropdown-toggle-course-type-menu');
    const defaultTypeLabel = typeMenu.textContent ?? '';

    await user.click(typeMenu);
    await user.click(screen.getByTestId('item-menu-active-courses'));
    await user.type(screen.getByRole('searchbox'), 'no such course');
    await screen.findByTestId('courses-not-found-alert');

    await user.click(screen.getByRole('button', { name: /clear filters/i }));

    expect(await screen.findByText(studioHomeMock.courses[0].displayName)).toBeInTheDocument();
    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(screen.getByTestId('dropdown-toggle-course-type-menu')).toHaveTextContent(defaultTypeLabel);
  });

  it('should sort the courses', async () => {
    const user = userEvent.setup();
    renderComponent();
    await screen.findByText(studioHomeMock.courses[0].displayName);

    await user.click(screen.getByTestId('dropdown-toggle-courses-order-menu'));
    await user.click(screen.getByTestId('item-menu-newest-courses'));

    await waitFor(() => {
      expect(coursesRequestParams()).toContainEqual(expect.objectContaining({ order: '-created' }));
    });
  });

  it('should load the list again when going back to a filter that was shown before', async () => {
    const user = userEvent.setup();
    // Like the app, where a page loaded before would otherwise come from the cache.
    queryClient.setDefaultOptions({ queries: { retry: false, staleTime: 60 * 60_000 } });
    renderComponent();
    await screen.findByText(studioHomeMock.courses[0].displayName);
    const unfilteredRequests = () =>
      coursesRequestParams().filter((params) => !params.archived_only && !params.active_only).length;

    await user.click(screen.getByTestId('dropdown-toggle-course-type-menu'));
    await user.click(screen.getByTestId('item-menu-active-courses'));
    await waitFor(() => {
      expect(coursesRequestParams()).toContainEqual(expect.objectContaining({ active_only: true }));
    });
    const requestsBefore = unfilteredRequests();

    await user.click(screen.getByTestId('dropdown-toggle-course-type-menu'));
    await user.click(screen.getByTestId('item-menu-all-courses'));

    await waitFor(() => expect(unfilteredRequests()).toBe(requestsBefore + 1));
  });

  it('should load the list again when the sort order already in effect is picked', async () => {
    const user = userEvent.setup();
    renderComponent();
    await screen.findByText(studioHomeMock.courses[0].displayName);
    const requestsBefore = coursesRequestParams().length;

    await user.click(screen.getByTestId('dropdown-toggle-courses-order-menu'));
    await user.click(screen.getByTestId('item-menu-az-courses'));

    await waitFor(() => expect(coursesRequestParams()).toHaveLength(requestsBefore + 1));
  });

  it('should search the courses', async () => {
    const user = userEvent.setup();
    renderComponent();
    await screen.findByText(studioHomeMock.courses[0].displayName);

    await user.type(screen.getByRole('searchbox'), 'risk');

    await waitFor(() => {
      expect(coursesRequestParams()).toContainEqual(expect.objectContaining({ search: 'risk', page: 1 }));
    });
  });

  it('should render processing courses component when isShowProcessing is true', async () => {
    axiosMock.onGet(coursesUrl).reply(
      200,
      coursesResponse(studioHomeMock.courses, {
        in_process_course_actions: [{
          display_name: 'Rerun in progress',
          course_key: 'course-v1:edX+Rerun+2024',
          org: 'edX',
          number: 'Rerun',
          run: '2024',
          is_failed: false,
          is_in_progress: true,
          dismiss_link: '/course_notifications/1',
        }],
      }),
    );
    renderComponent({ isShowProcessing: true });
    expect(await screen.findByTestId('processing-courses-title')).toBeInTheDocument();
    expect(screen.getByText('Rerun in progress')).toBeInTheDocument();
  });

  it('should not render processing courses component when there are none', async () => {
    renderComponent({ isShowProcessing: true });
    await screen.findByText(studioHomeMock.courses[0].displayName);
    expect(screen.queryByTestId('processing-courses-title')).not.toBeInTheDocument();
  });

  it('should render CollapsibleStateWithAction when courseCreatorStatus is denied', async () => {
    axiosMock.onGet(getStudioHomeApiUrl()).reply(200, {
      ...studioHomeMock,
      courseCreatorStatus: COURSE_CREATOR_STATES.denied,
    });
    renderComponent();
    expect(await screen.findByTestId('collapsible-state-with-action')).toBeInTheDocument();
  });

  it('should show rerun link when user can rerun courses', async () => {
    const user = userEvent.setup();
    renderComponent();
    await screen.findByText(studioHomeMock.courses[0].displayName);

    await user.click(screen.getByRole('button', { name: /course actions/i }));

    expect(await screen.findByRole('link', { name: messages.btnReRunText.defaultMessage })).toBeInTheDocument();
  });

  it('should hide rerun link when reruns are not allowed', async () => {
    axiosMock.onGet(getStudioHomeApiUrl()).reply(200, {
      ...studioHomeMock,
      allowCourseReruns: false,
    });
    const user = userEvent.setup();
    renderComponent();
    await waitFor(() => {
      expect(queryClient.getQueryData(studioHomeQueryKeys.home())).toMatchObject({ allowCourseReruns: false });
    });
    await screen.findByText(studioHomeMock.courses[0].displayName);

    await user.click(screen.getByRole('button', { name: /course actions/i }));

    expect(await screen.findByRole('link', { name: messages.viewLiveBtnText.defaultMessage })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: messages.btnReRunText.defaultMessage })).not.toBeInTheDocument();
  });

  it('should render displayNumber in the card subtitle when it is provided', async () => {
    axiosMock.onGet(coursesUrl).reply(
      200,
      coursesResponse([{
        ...studioHomeMock.courses[0],
        number: '123',
        display_number: 'DISP-999',
      }]),
    );
    renderComponent();
    expect(await screen.findByText(/DISP-999/)).toBeInTheDocument();
    expect(screen.queryByText(/\/ 123 \//)).not.toBeInTheDocument();
  });

  it('should fall back to number in the card subtitle when displayNumber is empty', async () => {
    axiosMock.onGet(coursesUrl).reply(
      200,
      coursesResponse([{
        ...studioHomeMock.courses[0],
        number: '123',
        display_number: '',
      }]),
    );
    renderComponent();
    expect(await screen.findByText(/\/ 123 \//)).toBeInTheDocument();
  });

  it('should render displayOrg in the card subtitle when it is provided', async () => {
    axiosMock.onGet(coursesUrl).reply(
      200,
      coursesResponse([{
        ...studioHomeMock.courses[0],
        org: 'HarvardX',
        display_org: 'Harvard University',
      }]),
    );
    renderComponent();
    expect(await screen.findByText(/Harvard University \//)).toBeInTheDocument();
    expect(screen.queryByText(/HarvardX \//)).not.toBeInTheDocument();
  });

  it('should fall back to org in the card subtitle when displayOrg is empty', async () => {
    axiosMock.onGet(coursesUrl).reply(
      200,
      coursesResponse([{
        ...studioHomeMock.courses[0],
        org: 'HarvardX',
        display_org: '',
      }]),
    );
    renderComponent();
    expect(await screen.findByText(/HarvardX \//)).toBeInTheDocument();
  });

  describe('with the parameters in the page URL', () => {
    const LocationDisplay = () => {
      const location = useLocation();
      return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
    };

    const renderAt = (url: string) =>
      render(
        <CourseListProvider paramsInUrl>
          <CoursesList />
          <LocationDisplay />
          <Link to="/home?active_only=true">Active courses link</Link>
        </CourseListProvider>,
        { routerProps: { initialEntries: [url] } },
      );

    const currentUrl = () => screen.getByTestId('location').textContent;
    const typeMenu = () => screen.getByTestId('dropdown-toggle-course-type-menu');
    const orderMenu = () => screen.getByTestId('dropdown-toggle-courses-order-menu');

    it('should ask for the filters in the URL, and show them', async () => {
      renderAt('/home?search=risk&order=-created&archived_only=true&page=2');
      await screen.findByText(studioHomeMock.courses[0].displayName);

      expect(coursesRequestParams()[0]).toEqual({
        page: 2,
        page_size: 10,
        search: 'risk',
        order: '-created',
        archived_only: true,
      });
      expect(screen.getByRole('searchbox')).toHaveValue('risk');
      expect(typeMenu()).toHaveTextContent('Archived');
      expect(orderMenu()).toHaveTextContent('Newest');
    });

    it('should go back to all the courses from a URL that asks for the archived ones', async () => {
      const user = userEvent.setup();
      renderAt('/home?archived_only=true');
      await screen.findByText(studioHomeMock.courses[0].displayName);
      expect(typeMenu()).toHaveTextContent('Archived');

      await user.click(typeMenu());
      await user.click(screen.getByTestId('item-menu-all-courses'));

      expect(currentUrl()).toBe('/home');
      expect(typeMenu()).toHaveTextContent('All courses');
      await waitFor(() => expect(coursesRequestParams().at(-1).archived_only).toBeUndefined());
    });

    it('should write the filters to the URL, next to its other parameters', async () => {
      const user = userEvent.setup();
      axiosMock.onGet(`${coursesUrl}?org=edX`).reply(200, { ...coursesResponse(), num_pages: 3 });
      renderAt('/home?org=edX&unrelated=1');
      await screen.findByText(studioHomeMock.courses[0].displayName);

      await user.click(typeMenu());
      await user.click(screen.getByTestId('item-menu-active-courses'));
      expect(currentUrl()).toBe('/home?org=edX&unrelated=1&active_only=true');

      await user.click(orderMenu());
      await user.click(screen.getByTestId('item-menu-newest-courses'));
      expect(currentUrl()).toBe('/home?org=edX&unrelated=1&active_only=true&order=-created');

      await user.click(screen.getByRole('button', { name: /next/i }));
      expect(currentUrl()).toBe('/home?org=edX&unrelated=1&active_only=true&order=-created&page=2');

      // A search starts again at the first page.
      await user.type(screen.getByRole('searchbox'), 'risk');
      await waitFor(() => {
        expect(currentUrl()).toBe('/home?org=edX&unrelated=1&active_only=true&order=-created&search=risk');
      });
    });

    it('should remove the filters from the URL when they are cleared', async () => {
      const user = userEvent.setup();
      axiosMock.onGet(`${coursesUrl}?org=edX`).reply((config) => [
        200,
        config.params.search ? coursesResponse([]) : coursesResponse(),
      ]);
      renderAt('/home?org=edX&search=nothing&order=created&active_only=true');
      await screen.findByTestId('courses-not-found-alert');

      await user.click(screen.getByRole('button', { name: /clear filters/i }));

      expect(currentUrl()).toBe('/home?org=edX');
      expect(await screen.findByText(studioHomeMock.courses[0].displayName)).toBeInTheDocument();
      expect(screen.getByRole('searchbox')).toHaveValue('');
      expect(typeMenu()).toHaveTextContent('All courses');
      expect(orderMenu()).toHaveTextContent('Name A-Z');
    });

    it('should follow the URL when something else changes it', async () => {
      const user = userEvent.setup();
      renderAt('/home?search=risk');
      await screen.findByText(studioHomeMock.courses[0].displayName);

      await user.click(screen.getByRole('link', { name: 'Active courses link' }));

      expect(typeMenu()).toHaveTextContent('Active');
      expect(screen.getByRole('searchbox')).toHaveValue('');
      await waitFor(() => {
        expect(coursesRequestParams().at(-1)).toEqual(expect.objectContaining({ active_only: true, search: '' }));
      });
    });

    it('should ignore the values in the URL that it cannot use', async () => {
      renderAt('/home?order=nonsense&page=-3&archived_only=maybe');
      await screen.findByText(studioHomeMock.courses[0].displayName);

      expect(coursesRequestParams()[0]).toEqual({
        page: 1,
        page_size: 10,
        search: '',
        order: 'display_name',
      });
      expect(typeMenu()).toHaveTextContent('All courses');
      expect(orderMenu()).toHaveTextContent('Name A-Z');
    });
  });
});
