import { LayoutOperationTypes, useWidgets, WidgetOperationTypes } from '@openedx/frontend-base';

import { SidebarSlotStateContext, type SidebarSlotState } from '@src/generic/sidebar';
import {
  addSlotOperations,
  initializeMocks,
  render,
  screen,
  within,
} from '@src/testUtils';

import CourseAuthoringOutlineSidebarSlot, { courseAuthoringOutlineSidebarSlotId } from '.';

describe('CourseAuthoringOutlineSidebarSlot', () => {
  const props = {
    courseId: 'course-v1:edX+DemoX+Demo_Course',
    courseName: 'Demo course',
    sections: [{
      id: 'block-v1:edX+DemoX+Demo_Course+type@chapter+block@section',
      displayName: 'Section 1',
      graded: false,
      category: 'chapter',
    }],
  };

  const state: SidebarSlotState = {
    currentPageKey: 'analytics',
    setCurrentPageKey: jest.fn(),
    isOpen: true,
    toggle: jest.fn(),
  };

  const renderSlot = () =>
    render(
      <SidebarSlotStateContext.Provider value={state}>
        <CourseAuthoringOutlineSidebarSlot {...props} />
      </SidebarSlotStateContext.Provider>,
    );

  beforeEach(() => {
    initializeMocks();
  });

  it('renders no page of its own: the outline sidebar app adds them', () => {
    const { container } = renderSlot();

    // Not even the sidebar's empty column.
    expect(container).toBeEmptyDOMElement();
  });

  it('shows a page added to it, which receives its props', () => {
    const Page = jest.fn<JSX.Element, [object]>(() => <p>Analytics</p>);
    addSlotOperations([
      {
        slotId: courseAuthoringOutlineSidebarSlotId,
        id: 'org.example.widget.analytics',
        op: WidgetOperationTypes.APPEND,
        component: Page,
      },
      {
        slotId: courseAuthoringOutlineSidebarSlotId,
        op: WidgetOperationTypes.OPTIONS,
        relatedId: 'org.example.widget.analytics',
        options: { pageKey: 'analytics', icon: () => null, title: { id: 'analytics', defaultMessage: 'Analytics' } },
      },
    ]);

    renderSlot();

    expect(within(screen.getByTestId('sidebar-toggle')).getByRole('button', { name: 'Analytics' })).toBeInTheDocument();
    expect(screen.getByTestId('sidebar-toggle').closest('.sidebar.sidebar-layout__aside')).not.toBeNull();
    expect(screen.getByText('Analytics', { selector: 'p' })).toBeInTheDocument();
    expect(Page.mock.calls[0][0]).toEqual(props);
  });

  it('lets a site replace its layout', () => {
    const Layout = () => <div>{useWidgets().length} widgets</div>;
    addSlotOperations([
      { slotId: courseAuthoringOutlineSidebarSlotId, op: LayoutOperationTypes.REPLACE, component: Layout },
      {
        slotId: courseAuthoringOutlineSidebarSlotId,
        id: 'org.example.widget',
        op: WidgetOperationTypes.APPEND,
        element: null,
      },
    ]);

    renderSlot();

    expect(screen.getByText('1 widgets')).toBeInTheDocument();
  });
});
