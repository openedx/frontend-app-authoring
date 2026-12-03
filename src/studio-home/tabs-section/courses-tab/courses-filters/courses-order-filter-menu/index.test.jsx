import {
  fireEvent,
  initializeMocks,
  render,
  screen,
} from '@src/testUtils';

import { CourseListProvider } from '../../CourseListContext';
import CoursesOrderFilterMenu from '.';
import message from './messages';

describe('CoursesTypesFilterMenu', () => {
  const onItemMenuSelectedMock = jest.fn();

  const renderComponent = (overrideProps = {}) =>
    render(
      <CourseListProvider>
        <CoursesOrderFilterMenu
          onItemMenuSelected={onItemMenuSelectedMock}
          {...overrideProps}
        />
      </CourseListProvider>,
    );

  beforeEach(() => {
    initializeMocks();
  });

  it('renders component', () => {
    renderComponent();
    expect(screen.getByText('Name A-Z')).toBeInTheDocument();
  });

  it('should render without crashing', () => {
    renderComponent();
    const courseOrderMenu = screen.getByTestId('dropdown-toggle-courses-order-menu');
    expect(courseOrderMenu).toBeInTheDocument();
  });

  it('should show the items when the menu is clicked', () => {
    renderComponent();
    const courseOrderMenuFilter = screen.getByTestId('dropdown-toggle-courses-order-menu');
    fireEvent.click(courseOrderMenuFilter);
    const { defaultMessage: ascendantCoursesMenuText } = message.coursesOrderFilterMenuAscendantCurses;
    const { defaultMessage: descendantCoursesMenuText } = message.coursesOrderFilterMenuDescendantCurses;
    const { defaultMessage: newWestCoursesMenuText } = message.coursesOrderFilterMenuNewestCurses;
    const { defaultMessage: oldestCoursesMenuText } = message.coursesOrderFilterMenuOldestCurses;
    const ascendantCoursesMenuItem = screen.getByTestId('item-menu-az-courses');
    const descendantCoursesMenuItem = screen.getByText(descendantCoursesMenuText);
    const newestCoursesMenuItem = screen.getByText(newWestCoursesMenuText);
    const oldestCoursesMenuItem = screen.getByText(oldestCoursesMenuText);
    expect(ascendantCoursesMenuItem.textContent).toContain(ascendantCoursesMenuText);
    expect(descendantCoursesMenuItem).toBeInTheDocument();
    expect(newestCoursesMenuItem).toBeInTheDocument();
    expect(oldestCoursesMenuItem).toBeInTheDocument();
  });

  it('should show an icon when a menu item is selected', () => {
    renderComponent();
    const courseOrderMenu = screen.getByTestId('dropdown-toggle-courses-order-menu');
    fireEvent.click(courseOrderMenu);
    const ascendantCoursesMenuItem = screen.getByTestId('item-menu-az-courses');
    fireEvent.click(ascendantCoursesMenuItem);
    fireEvent.click(courseOrderMenu);
    expect(screen.getByTestId('menu-item-icon')).toBeInTheDocument();
  });

  it('should call onCourseTypeSelected function when a menu item is selected', () => {
    renderComponent();
    const courseOrderMenu = screen.getByTestId('dropdown-toggle-courses-order-menu');
    fireEvent.click(courseOrderMenu);
    const ascendantCoursesMenuItem = screen.getByTestId('item-menu-az-courses');
    fireEvent.click(ascendantCoursesMenuItem);
    expect(onItemMenuSelectedMock).toHaveBeenCalled();
  });
});
