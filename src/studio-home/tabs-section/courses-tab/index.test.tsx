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

import { CoursesList } from '.';
import { CourseListProvider } from './CourseListContext';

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
});
