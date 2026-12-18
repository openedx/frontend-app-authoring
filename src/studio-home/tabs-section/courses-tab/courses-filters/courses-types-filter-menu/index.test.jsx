import {
  fireEvent,
  initializeMocks,
  render,
  screen,
} from '@src/testUtils';

import CoursesTypesFilterMenu from '.';
import message from './messages';

describe('CoursesTypesFilterMenu', () => {
  const onItemMenuSelectedMock = jest.fn();

  const renderComponent = (overrideProps = {}) =>
    render(
      <CoursesTypesFilterMenu
        onItemMenuSelected={onItemMenuSelectedMock}
        {...overrideProps}
      />,
    );

  beforeEach(() => {
    initializeMocks();
  });

  it('renders component', () => {
    renderComponent();
    expect(screen.getByText('All courses')).toBeInTheDocument();
  });

  it('should render without crashing', () => {
    renderComponent();
    const courseTypesMenu = screen.getByTestId('dropdown-toggle-course-type-menu');
    expect(courseTypesMenu).toBeInTheDocument();
  });

  it('should show the items when the menu is clicked', () => {
    renderComponent();
    const courseTypeMenuFilter = screen.getByTestId('dropdown-toggle-course-type-menu');
    fireEvent.click(courseTypeMenuFilter);
    const { defaultMessage: activeCoursesMenuText } = message.coursesTypesFilterMenuActiveCurses;
    const { defaultMessage: allCoursesMenuText } = message.coursesTypesFilterMenuAllCurses;
    const { defaultMessage: archiveCoursesMenuText } = message.coursesTypesFilterMenuArchivedCurses;
    const activeCoursesMenuItem = screen.getByText(activeCoursesMenuText);
    const allCoursesMenuItem = screen.getByTestId('item-menu-all-courses');
    const archiveCoursesMenuItem = screen.getByText(archiveCoursesMenuText);
    expect(activeCoursesMenuItem).toBeInTheDocument();
    expect(allCoursesMenuItem.textContent).toContain(allCoursesMenuText);
    expect(archiveCoursesMenuItem).toBeInTheDocument();
  });

  it('should show the selected item, with an icon next to it in the menu', () => {
    renderComponent({ selectedValue: 'activeCourses' });
    const courseTypesMenu = screen.getByTestId('dropdown-toggle-course-type-menu');
    expect(courseTypesMenu).toHaveTextContent(message.coursesTypesFilterMenuActiveCurses.defaultMessage);
    fireEvent.click(courseTypesMenu);
    expect(screen.getByTestId('item-menu-active-courses')).toContainElement(screen.getByTestId('menu-item-icon'));
  });

  it('should call onCourseTypeSelected function when a menu item is selected', () => {
    renderComponent();
    const courseTypesMenu = screen.getByTestId('dropdown-toggle-course-type-menu');
    fireEvent.click(courseTypesMenu);
    const activeCoursesMenuItem = screen.getByTestId('item-menu-active-courses');
    fireEvent.click(activeCoursesMenuItem);
    expect(onItemMenuSelectedMock).toHaveBeenCalledWith('activeCourses');
  });
});
