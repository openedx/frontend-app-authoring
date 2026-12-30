import {
  fireEvent,
  initializeMocks,
  render,
  screen,
  userEvent,
  waitFor,
} from '@src/testUtils';

import { CourseListProvider, useCourseListParams } from '../CourseListContext';
import CoursesFilters from '.';

/** Shows the current course list parameters, so the tests can check them */
const ParamsProbe = () => {
  const { params, isFiltered } = useCourseListParams();
  return <pre data-testid="params">{JSON.stringify({ ...params, isFiltered })}</pre>;
};

const currentParams = () => JSON.parse(screen.getByTestId('params').textContent);

describe('CoursesFilters', () => {
  // eslint-disable-next-line react/prop-types
  const renderComponent = (overrideProps = {}, initialParams = undefined) =>
    render(
      <CourseListProvider initialParams={initialParams}>
        <CoursesFilters {...overrideProps} />
        <ParamsProbe />
      </CourseListProvider>,
    );

  beforeEach(() => {
    initializeMocks();
  });

  it('renders component', () => {
    renderComponent();
    expect(screen.getByText('search')).toBeInTheDocument();
  });

  it('should render without crashing', () => {
    renderComponent();
    const searchInput = screen.getByTestId('input-filter-courses-search');
    expect(searchInput).toBeInTheDocument();
  });

  it('should render type courses menu and order curses menu', () => {
    renderComponent();
    const courseTypeMenuFilter = screen.getByTestId('dropdown-toggle-course-type-menu');
    const courseOrderMenuFilter = screen.getByTestId('dropdown-toggle-courses-order-menu');
    expect(courseTypeMenuFilter).toBeInTheDocument();
    expect(courseOrderMenuFilter).toBeInTheDocument();
  });

  it('should update the search parameter after a debounce delay when the search input changes', async () => {
    renderComponent();
    const searchInput = screen.getByRole('searchbox');
    fireEvent.change(searchInput, { target: { value: 'test' } });
    await waitFor(() =>
      expect(currentParams()).toMatchObject({
        search: 'test',
        currentPage: 1,
        isFiltered: true,
      }), { timeout: 1000 });
  });

  it('should set the parameters when a menu item of course type menu is selected', () => {
    renderComponent();
    const courseTypeMenuFilter = screen.getByTestId('dropdown-toggle-course-type-menu');
    fireEvent.click(courseTypeMenuFilter);
    const activeCoursesMenuItem = screen.getByTestId('item-menu-active-courses');
    fireEvent.click(activeCoursesMenuItem);

    expect(currentParams()).toEqual({
      currentPage: 1,
      pageSize: 10,
      search: '',
      order: 'display_name',
      isFiltered: true,
      activeOnly: true,
    });
    expect(courseTypeMenuFilter).toHaveTextContent('Active');

    fireEvent.click(courseTypeMenuFilter);
    fireEvent.click(screen.getByTestId('item-menu-archived-courses'));
    expect(currentParams()).toMatchObject({ archivedOnly: true });
    expect(currentParams().activeOnly).toBeUndefined();
    expect(courseTypeMenuFilter).toHaveTextContent('Archived');

    fireEvent.click(courseTypeMenuFilter);
    fireEvent.click(screen.getByTestId('item-menu-all-courses'));
    expect(currentParams().activeOnly).toBeUndefined();
    expect(currentParams().archivedOnly).toBeUndefined();
    expect(currentParams().isFiltered).toBe(false);
    expect(courseTypeMenuFilter).toHaveTextContent('All courses');
  });

  it('should go back to the first page when a menu item is selected', () => {
    renderComponent({}, { currentPage: 3 });
    fireEvent.click(screen.getByTestId('dropdown-toggle-course-type-menu'));
    fireEvent.click(screen.getByTestId('item-menu-active-courses'));
    expect(currentParams()).toMatchObject({ currentPage: 1 });
  });

  it('should set the order when a menu item of course order menu is selected', () => {
    renderComponent();
    const courseOrderMenuFilter = screen.getByTestId('dropdown-toggle-courses-order-menu');
    fireEvent.click(courseOrderMenuFilter);
    fireEvent.click(screen.getByTestId('item-menu-za-courses'));
    expect(currentParams()).toMatchObject({ order: '-display_name', isFiltered: true });

    fireEvent.click(courseOrderMenuFilter);
    fireEvent.click(screen.getByTestId('item-menu-oldest-courses'));
    expect(currentParams()).toMatchObject({ order: 'created' });

    fireEvent.click(courseOrderMenuFilter);
    fireEvent.click(screen.getByTestId('item-menu-az-courses'));
    expect(currentParams()).toMatchObject({ order: 'display_name', isFiltered: false });
    expect(courseOrderMenuFilter).toHaveTextContent('Name A-Z');
  });

  it('should show the filters the list starts with', () => {
    renderComponent({}, { search: 'risk', order: '-created', archivedOnly: true });
    expect(screen.getByRole('searchbox')).toHaveValue('risk');
    expect(screen.getByTestId('dropdown-toggle-course-type-menu')).toHaveTextContent('Archived');
    expect(screen.getByTestId('dropdown-toggle-courses-order-menu')).toHaveTextContent('Newest');
  });

  it('should update the search parameter on Enter before the debounce delay', async () => {
    jest.useFakeTimers();
    try {
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      renderComponent();
      const searchInput = screen.getByRole('searchbox');
      await user.type(searchInput, 'testing');
      expect(currentParams().search).toBe('');
      await user.type(searchInput, '{enter}');
      expect(currentParams()).toMatchObject({
        search: 'testing',
        currentPage: 1,
        isFiltered: true,
      });
    } finally {
      jest.useRealTimers();
    }
  });

  it('should not change the parameters when the search input contains only spaces', async () => {
    renderComponent();
    const searchInput = screen.getByRole('searchbox');
    fireEvent.change(searchInput, { target: { value: '   ' } });
    // Wait longer than the debounce delay
    await new Promise((resolve) => {
      setTimeout(resolve, 500);
    });
    expect(currentParams()).toMatchObject({ search: '', isFiltered: false });
  });

  it('should display the loading spinner when isLoading is true', () => {
    renderComponent({ isLoading: true });
    const spinner = screen.getByTestId('loading-search-spinner');
    expect(spinner).toBeInTheDocument();
  });

  it('should not display the loading spinner when isLoading is false', () => {
    renderComponent({ isLoading: false });
    const spinner = screen.queryByTestId('loading-search-spinner');
    expect(spinner).not.toBeInTheDocument();
  });

  it('should clear the search input when the reset button is clicked', async () => {
    renderComponent();
    const searchInput = screen.getByRole('searchbox');
    fireEvent.change(searchInput, { target: { value: 'test' } });
    const form = searchInput.closest('form');
    const resetButton = form.querySelector('button[type="reset"]');
    fireEvent.click(resetButton);
    expect(searchInput.value).toBe('');
  });
});
