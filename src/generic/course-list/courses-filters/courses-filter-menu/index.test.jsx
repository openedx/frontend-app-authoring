import {
  fireEvent,
  initializeMocks,
  render,
  screen,
} from '@src/testUtils';

import CoursesFilterMenu from '.';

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
      <CoursesFilterMenu
        menuItems={menuItemsMock}
        onItemMenuSelected={onCourseTypeSelectedMock}
        id="course-filter-menu-toggle"
        {...overrideProps}
      />,
    );

  beforeEach(() => {
    initializeMocks();
    onCourseTypeSelectedMock.mockClear();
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

  it('should show the selected item on the toggle, and an icon next to it in the menu', () => {
    renderComponent({ selectedValue: 'upcoming-courses' });
    const courseFilterMenuToggle = screen.getByTestId('course-filter-menu-toggle');
    expect(courseFilterMenuToggle).toHaveTextContent('Upcoming');
    fireEvent.click(courseFilterMenuToggle);
    expect(screen.getAllByTestId('menu-item-icon')).toHaveLength(1);
    expect(screen.getByTestId('item-menu-upcoming-courses')).toContainElement(screen.getByTestId('menu-item-icon'));
  });

  it('should not show an icon when no item is selected', () => {
    renderComponent();
    fireEvent.click(screen.getByTestId('course-filter-menu-toggle'));
    expect(screen.queryByTestId('menu-item-icon')).not.toBeInTheDocument();
  });

  it('should call onCourseTypeSelected function when a menu item is selected', () => {
    renderComponent();
    const courseFilterMenuToggle = screen.getByTestId('course-filter-menu-toggle');
    expect(courseFilterMenuToggle).toBeInTheDocument();
    fireEvent.click(courseFilterMenuToggle);
    const activeCoursesMenuItem = screen.getByTestId('item-menu-active-courses');
    fireEvent.click(activeCoursesMenuItem);
    expect(onCourseTypeSelectedMock).toHaveBeenCalledWith('active-courses');
  });
});
