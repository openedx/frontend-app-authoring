import {
  fireEvent,
  initializeMocks,
  render,
  screen,
} from '@src/testUtils';

import { CourseListProvider, useCourseListParams } from '../../CourseListContext';
import CoursesFilterMenu from '.';

/** A button that sets `cleanFilters`, like a "clear filters" action would */
const CleanFiltersButton = () => {
  const { updateParams } = useCourseListParams();
  return <button type="button" onClick={() => updateParams({ cleanFilters: true })}>clean</button>;
};

describe('CoursesFilterMenu', () => {
  const onCourseTypeSelectedMock = jest.fn();

  const menuItemsMock = [
    {
      id: 'active-courses',
      name: 'Active',
      value: 'active-courses',
    },
    {
      id: 'upcoming-courses',
      name: 'Upcoming',
      value: 'upcoming-courses',
    },
    {
      id: 'archived-courses',
      name: 'Archived',
      value: 'archived-courses',
    },
  ];

  const renderComponent = (overrideProps = {}) =>
    render(
      <CourseListProvider>
        <CoursesFilterMenu
          menuItems={menuItemsMock}
          onItemMenuSelected={onCourseTypeSelectedMock}
          id="course-filter-menu-toggle"
          {...overrideProps}
        />
        <CleanFiltersButton />
      </CourseListProvider>,
    );

  beforeEach(() => {
    initializeMocks();
  });

  it('renders component', () => {
    const { container } = renderComponent();
    expect(container.querySelector('.dropdown')).toBeInTheDocument();
  });

  it('should render without crashing', () => {
    renderComponent();
    const courseFilterMenuToggle = screen.getByTestId('course-filter-menu-toggle');
    expect(courseFilterMenuToggle).toBeInTheDocument();
  });

  it('should show the items when the menu is clicked', () => {
    renderComponent();
    const courseFilterMenuToggle = screen.getByTestId('course-filter-menu-toggle');
    expect(courseFilterMenuToggle).toBeInTheDocument();
    fireEvent.click(courseFilterMenuToggle);
    const activeCoursesMenuItem = screen.getByText('Active');
    const upcomingCoursesMenuItem = screen.getByText('Upcoming');
    const archiveCoursesMenuItem = screen.getByText('Archived');
    expect(activeCoursesMenuItem).toBeInTheDocument();
    expect(upcomingCoursesMenuItem).toBeInTheDocument();
    expect(archiveCoursesMenuItem).toBeInTheDocument();
  });

  it('should show an icon when a menu item is selected', () => {
    renderComponent();
    const courseFilterMenuToggle = screen.getByTestId('course-filter-menu-toggle');
    expect(courseFilterMenuToggle).toBeInTheDocument();
    fireEvent.click(courseFilterMenuToggle);
    const activeCoursesMenuItem = screen.getByTestId('item-menu-active-courses');
    fireEvent.click(activeCoursesMenuItem);
    fireEvent.click(courseFilterMenuToggle);
    expect(screen.getByTestId('menu-item-icon')).toBeInTheDocument();
  });

  it('should call onCourseTypeSelected function when a menu item is selected', () => {
    renderComponent();
    const courseFilterMenuToggle = screen.getByTestId('course-filter-menu-toggle');
    expect(courseFilterMenuToggle).toBeInTheDocument();
    fireEvent.click(courseFilterMenuToggle);
    const activeCoursesMenuItem = screen.getByTestId('item-menu-active-courses');
    fireEvent.click(activeCoursesMenuItem);
    expect(onCourseTypeSelectedMock).toHaveBeenCalled();
  });

  it('should go back to the default item when the filters are cleaned', () => {
    renderComponent({ defaultItemSelectedText: 'Default' });
    const courseFilterMenuToggle = screen.getByTestId('course-filter-menu-toggle');
    fireEvent.click(courseFilterMenuToggle);
    fireEvent.click(screen.getByTestId('item-menu-active-courses'));
    expect(courseFilterMenuToggle).toHaveTextContent('Active');

    fireEvent.click(screen.getByRole('button', { name: 'clean' }));
    expect(courseFilterMenuToggle).toHaveTextContent('Default');
  });
});
