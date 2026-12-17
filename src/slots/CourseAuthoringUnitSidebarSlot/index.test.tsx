import { LayoutOperationTypes, useWidgets, WidgetOperationTypes } from '@openedx/frontend-base';

import {
  UnitSidebarPagesContext,
  useUnitSidebarPagesContext,
} from '@src/course-unit/unit-sidebar/UnitSidebarPagesContext';
import type { SidebarPage } from '@src/generic/sidebar';
import { addSlotOperations, initializeMocks, render, screen } from '@src/testUtils';

import CourseAuthoringUnitSidebarSlot, { courseAuthoringUnitSidebarSlotId } from '.';

jest.mock('@src/course-unit/unit-sidebar/UnitSidebar', () => ({
  UnitSidebar: () => 'Unit sidebar',
}));
// The sidebar's pages, which the pages context module imports: this test is about the slot, not the pages.
jest.mock('@src/course-unit/unit-sidebar/AddSidebar', () => ({ AddSidebar: () => null }));
jest.mock('@src/course-unit/unit-sidebar/UnitAlignSidebar', () => ({ UnitAlignSidebar: () => null }));
jest.mock('@src/course-unit/unit-sidebar/unit-info/InfoSidebar', () => ({ InfoSidebar: () => null }));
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

  beforeEach(() => {
    initializeMocks();
  });

  it('renders the unit sidebar by default', () => {
    render(<CourseAuthoringUnitSidebarSlot {...props} />);

    expect(screen.getByText('Unit sidebar')).toBeInTheDocument();
  });

  it('passes its props to a widget that replaces the default content', () => {
    const Widget = jest.fn<null, [object]>(() => null);
    addSlotOperations([{
      slotId: courseAuthoringUnitSidebarSlotId,
      id: 'org.example.widget',
      op: WidgetOperationTypes.REPLACE,
      relatedId: 'defaultContent',
      component: Widget,
    }]);

    render(<CourseAuthoringUnitSidebarSlot {...props} />);

    expect(screen.queryByText('Unit sidebar')).not.toBeInTheDocument();
    expect(Widget.mock.calls[0][0]).toEqual(props);
  });

  it('lets a layout change the sidebar pages its widgets see', () => {
    const Widget = () => <span>{Object.keys(useUnitSidebarPagesContext()).join(', ')}</span>;
    const PagesLayout = () => {
      const widgets = useWidgets();
      const pages = { ...useUnitSidebarPagesContext(), analytics: {} as SidebarPage };
      return <UnitSidebarPagesContext.Provider value={pages}>{widgets}</UnitSidebarPagesContext.Provider>;
    };
    addSlotOperations([
      { slotId: courseAuthoringUnitSidebarSlotId, op: LayoutOperationTypes.REPLACE, component: PagesLayout },
      {
        slotId: courseAuthoringUnitSidebarSlotId,
        id: 'org.example.widget',
        op: WidgetOperationTypes.APPEND,
        component: Widget,
      },
    ]);

    render(
      <UnitSidebarPagesContext.Provider value={{ info: {} as SidebarPage }}>
        <CourseAuthoringUnitSidebarSlot {...props} />
      </UnitSidebarPagesContext.Provider>,
    );

    expect(document.body).toHaveTextContent('Unit sidebar');
    expect(screen.getByText('info, analytics')).toBeInTheDocument();
  });
});
