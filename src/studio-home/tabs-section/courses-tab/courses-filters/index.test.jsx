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
  const { params } = useCourseListParams();
  return <pre data-testid="params">{JSON.stringify(params)}</pre>;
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
      cleanFilters: false,
    });

    fireEvent.click(courseTypeMenuFilter);
    fireEvent.click(screen.getByTestId('item-menu-archived-courses'));
    expect(currentParams()).toMatchObject({ archivedOnly: true });
    expect(currentParams().activeOnly).toBeUndefined();

    fireEvent.click(courseTypeMenuFilter);
    fireEvent.click(screen.getByTestId('item-menu-all-courses'));
    expect(currentParams().activeOnly).toBeUndefined();
    expect(currentParams().archivedOnly).toBeUndefined();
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
    expect(currentParams()).toMatchObject({ order: 'display_name' });
  });

  it('should clear the search input when cleanFilters is true', () => {
    renderComponent({}, { cleanFilters: true });
    const searchInput = screen.getByRole('searchbox');
    expect(searchInput.value).toBe('');
  });

  it('should handle search input submission', async () => {
    const user = userEvent.setup();
    const handleSubmit = jest.fn();
    renderComponent({ onSubmitSearchField: handleSubmit });
    const searchInput = screen.getByRole('searchbox');
    await user.type(searchInput, 'testing{enter}');
    expect(handleSubmit).toHaveBeenCalled();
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
