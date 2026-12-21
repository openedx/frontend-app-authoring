import {
  LayoutOperationTypes,
  mergeAppConfig,
  useWidgets,
  WidgetOperationTypes,
} from '@openedx/frontend-base';

import { appId } from '@src/constants';
import { SidebarSlotStateContext, type SidebarSlotState } from '@src/generic/sidebar';
import {
  addSlotOperations,
  initializeMocks,
  render,
  screen,
  within,
} from '@src/testUtils';

import CourseAuthoringUnitSidebarSlot, { courseAuthoringUnitSidebarSlotId } from '.';

// The legacy sidebar, which the unit page's tests cover: here, what matters is that it gets the slot's props.
jest.mock('@src/course-unit/legacy-sidebar', () => ({
  __esModule: true,
  default: (props: object) => <p>Legacy sidebar: {Object.keys(props).join(', ')}</p>,
}));

describe('CourseAuthoringUnitSidebarSlot', () => {
  const props = {
    blockId: 'block-v1:edX+DemoX+Demo_Course+type@vertical+block@unit',
    courseId: 'course-v1:edX+DemoX+Demo_Course',
    unitTitle: 'Unit 1',
    xBlocks: [{ id: 'block-1', name: 'Problem', blockType: 'problem' }],
    readOnly: false,
    isUnitVerticalType: true,
    isSplitTestType: false,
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
        <CourseAuthoringUnitSidebarSlot {...props} />
      </SidebarSlotStateContext.Provider>,
    );

  beforeEach(() => {
    initializeMocks();
    mergeAppConfig(appId, { ENABLE_UNIT_PAGE_NEW_DESIGN: true });
  });

  it('renders no page of its own: the unit sidebar app adds them', () => {
    const { container } = renderSlot();

    // Not even the sidebar's empty column.
    expect(container).toBeEmptyDOMElement();
  });

  it('shows a page added to it, which receives its props', () => {
    const Page = jest.fn<JSX.Element, [object]>(() => <p>Analytics</p>);
    addSlotOperations([
      {
        slotId: courseAuthoringUnitSidebarSlotId,
        id: 'org.example.widget.analytics',
        op: WidgetOperationTypes.APPEND,
        component: Page,
      },
      {
        slotId: courseAuthoringUnitSidebarSlotId,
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

  it('shows the legacy sidebar, with the slot\'s props, without the new design', () => {
    mergeAppConfig(appId, { ENABLE_UNIT_PAGE_NEW_DESIGN: false });

    const { container } = renderSlot();

    expect(screen.getByText('Legacy sidebar: unitTitle, xBlocks, readOnly, isUnitVerticalType, isSplitTestType'))
      .toBeInTheDocument();
    expect(container.querySelector('.sidebar')).toBeNull();
    expect(container.querySelector('.sidebar-layout__aside')).not.toBeNull();
  });

  it.each([true, false])('lets a site replace its layout (new design: %s)', (isNewDesign) => {
    mergeAppConfig(appId, { ENABLE_UNIT_PAGE_NEW_DESIGN: isNewDesign });
    const Layout = () => <div>{useWidgets().length} widgets</div>;
    addSlotOperations([
      { slotId: courseAuthoringUnitSidebarSlotId, op: LayoutOperationTypes.REPLACE, component: Layout },
      {
        slotId: courseAuthoringUnitSidebarSlotId,
        id: 'org.example.widget',
        op: WidgetOperationTypes.APPEND,
        element: null,
      },
    ]);

    renderSlot();

    expect(screen.getByText('1 widgets')).toBeInTheDocument();
    expect(screen.queryByText(/Legacy sidebar/)).not.toBeInTheDocument();
  });
});
