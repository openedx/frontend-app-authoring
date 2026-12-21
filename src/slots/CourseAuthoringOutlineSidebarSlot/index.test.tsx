import { LayoutOperationTypes, useWidgets, WidgetOperationTypes } from '@openedx/frontend-base';

import {
  OutlineSidebarPagesContext,
  useOutlineSidebarPagesContext,
} from '@src/course-outline/outline-sidebar/OutlineSidebarPagesContext';
import type { SidebarPage } from '@src/generic/sidebar';
import { addSlotOperations, initializeMocks, render, screen } from '@src/testUtils';

import CourseAuthoringOutlineSidebarSlot, { courseAuthoringOutlineSidebarSlotId } from '.';

jest.mock('@src/course-outline/outline-sidebar/OutlineSidebar', () => () => 'Outline sidebar');
// The sidebar's pages, which the pages context module imports: this test is about the slot, not the pages.
jest.mock('@src/course-outline/outline-sidebar/AddSidebar', () => ({ AddSidebar: () => null }));
jest.mock('@src/course-outline/outline-sidebar/OutlineAlignSidebar', () => ({ OutlineAlignSidebar: () => null }));
jest.mock('@src/course-outline/outline-sidebar/OutlineHelpSidebar', () => () => null);
jest.mock('@src/course-outline/outline-sidebar/info-sidebar/InfoSidebar', () => ({ InfoSidebar: () => null }));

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

  beforeEach(() => {
    initializeMocks();
  });

  it('renders the outline sidebar by default', () => {
    render(<CourseAuthoringOutlineSidebarSlot {...props} />);

    expect(screen.getByText('Outline sidebar')).toBeInTheDocument();
  });

  it('passes its props to a widget that replaces the default content', () => {
    const Widget = jest.fn<null, [object]>(() => null);
    addSlotOperations([{
      slotId: courseAuthoringOutlineSidebarSlotId,
      id: 'org.example.widget',
      op: WidgetOperationTypes.REPLACE,
      relatedId: 'defaultContent',
      component: Widget,
    }]);

    render(<CourseAuthoringOutlineSidebarSlot {...props} />);

    expect(screen.queryByText('Outline sidebar')).not.toBeInTheDocument();
    expect(Widget.mock.calls[0][0]).toEqual(props);
  });

  it('lets a layout change the sidebar pages its widgets see', () => {
    const Widget = () => <span>{Object.keys(useOutlineSidebarPagesContext()).join(', ')}</span>;
    const PagesLayout = () => {
      const widgets = useWidgets();
      const pages = { ...useOutlineSidebarPagesContext(), analytics: {} as SidebarPage };
      return <OutlineSidebarPagesContext.Provider value={pages}>{widgets}</OutlineSidebarPagesContext.Provider>;
    };
    addSlotOperations([
      { slotId: courseAuthoringOutlineSidebarSlotId, op: LayoutOperationTypes.REPLACE, component: PagesLayout },
      {
        slotId: courseAuthoringOutlineSidebarSlotId,
        id: 'org.example.widget',
        op: WidgetOperationTypes.APPEND,
        component: Widget,
      },
    ]);

    render(
      <OutlineSidebarPagesContext.Provider value={{ info: {} as SidebarPage, help: {} as SidebarPage }}>
        <CourseAuthoringOutlineSidebarSlot {...props} />
      </OutlineSidebarPagesContext.Provider>,
    );

    expect(document.body).toHaveTextContent('Outline sidebar');
    expect(screen.getByText('info, help, analytics')).toBeInTheDocument();
  });
});
