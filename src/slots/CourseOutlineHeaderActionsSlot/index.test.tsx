import { WidgetOperationTypes } from '@openedx/frontend-base';

import { addSlotOperations, initializeMocks, render, screen } from '@src/testUtils';

import CourseOutlineHeaderActionsSlot, { courseOutlineHeaderActionsSlotId } from '.';

jest.mock('@src/course-outline/header-navigations/HeaderActions', () => () => 'Header actions');

describe('CourseOutlineHeaderActionsSlot', () => {
  const props = {
    courseId: 'course-v1:edX+DemoX+Demo_Course',
    isReIndexShow: false,
    isSectionsExpanded: false,
    isDisabledReindexButton: false,
    headerNavigationsActions: {
      handleNewSection: jest.fn(),
      handleReIndex: jest.fn(),
      handleExpandAll: jest.fn(),
      lmsLink: '',
    },
    hasSections: false,
    courseActions: {
      deletable: true,
      draggable: true,
      childAddable: true,
      duplicable: true,
    },
    errors: {},
    sections: [],
  };

  beforeEach(() => {
    initializeMocks();
  });

  it('renders the header actions by default', () => {
    render(<CourseOutlineHeaderActionsSlot {...props} />);

    expect(screen.getByText('Header actions')).toBeInTheDocument();
  });

  it('passes its props to a widget that replaces the default content', () => {
    const Widget = jest.fn<null, [object]>(() => null);
    addSlotOperations([{
      slotId: courseOutlineHeaderActionsSlotId,
      id: 'org.example.widget',
      op: WidgetOperationTypes.REPLACE,
      relatedId: 'defaultContent',
      component: Widget,
    }]);

    render(<CourseOutlineHeaderActionsSlot {...props} />);

    expect(screen.queryByText('Header actions')).not.toBeInTheDocument();
    expect(Widget.mock.calls[0][0]).toEqual(props);
  });
});
