import { WidgetOperationTypes } from '@openedx/frontend-base';

import { COURSE_BLOCK_NAMES } from '@src/constants';
import { addSlotOperations, initializeMocks, render, screen } from '@src/testUtils';

import CourseUnitHeaderActionsSlot, { courseUnitHeaderActionsSlotId } from '.';

jest.mock(
  '@src/course-unit/header-navigations/HeaderNavigations',
  () => ({ category }: { category: string; }) => `Header navigations: ${category}`,
);

describe('CourseUnitHeaderActionsSlot', () => {
  const props = {
    courseId: 'course-v1:edX+DemoX+Demo_Course',
    blockId: 'block-v1:edX+DemoX+Demo_Course+type@vertical+block@unit1',
    headerNavigationsActions: {
      handleViewLive: jest.fn(),
      handlePreview: jest.fn(),
      handleEdit: jest.fn(),
    },
    category: COURSE_BLOCK_NAMES.vertical.id,
    unitTitle: 'Mock Unit',
    verticalBlocks: [],
    isPublished: true,
  };

  const addWidget = () => {
    const Widget = jest.fn<null, [object]>(() => null);
    addSlotOperations([{
      slotId: courseUnitHeaderActionsSlotId,
      id: 'org.example.widget',
      op: WidgetOperationTypes.REPLACE,
      relatedId: 'defaultContent',
      component: Widget,
    }]);
    return Widget;
  };

  beforeEach(() => {
    initializeMocks();
  });

  it('renders the header navigations by default', () => {
    render(<CourseUnitHeaderActionsSlot {...props} />);

    expect(screen.getByText('Header navigations: vertical')).toBeInTheDocument();
  });

  it('passes its props to a widget that replaces the default content', () => {
    const Widget = addWidget();

    render(<CourseUnitHeaderActionsSlot {...props} />);

    expect(screen.queryByText('Header navigations: vertical')).not.toBeInTheDocument();
    expect(Widget.mock.calls[0][0]).toEqual({ ...props, isUnitVerticalType: true });
  });

  it('tells widgets whether the unit is a vertical', () => {
    const Widget = addWidget();

    render(<CourseUnitHeaderActionsSlot {...props} category="library" />);

    expect(Widget.mock.calls[0][0]).toEqual({ ...props, category: 'library', isUnitVerticalType: false });
  });
});
