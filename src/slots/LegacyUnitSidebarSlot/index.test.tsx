import { WidgetOperationTypes } from '@openedx/frontend-base';

import { addSlotOperations, initializeMocks, render, screen } from '@src/testUtils';

import LegacyUnitSidebarSlot, { legacyUnitSidebarSlotId } from '.';

describe('LegacyUnitSidebarSlot', () => {
  const props = {
    blockId: 'block-v1:edX+DemoX+Demo_Course+type@vertical+block@unit',
    courseId: 'course-v1:edX+DemoX+Demo_Course',
    unitTitle: 'Unit 1',
    xBlocks: [{ id: 'block-1', name: 'Problem', blockType: 'problem' }],
    readOnly: false,
  };

  beforeEach(() => {
    initializeMocks();
  });

  it('renders its children by default', () => {
    render(<LegacyUnitSidebarSlot {...props}>Sidebar sections</LegacyUnitSidebarSlot>);

    expect(screen.getByText('Sidebar sections')).toBeInTheDocument();
  });

  it('passes its props to a widget that replaces the default content', () => {
    const Widget = jest.fn<null, [object]>(() => null);
    addSlotOperations([{
      slotId: legacyUnitSidebarSlotId,
      id: 'org.example.widget',
      op: WidgetOperationTypes.REPLACE,
      relatedId: 'defaultContent',
      component: Widget,
    }]);

    render(<LegacyUnitSidebarSlot {...props}>Sidebar sections</LegacyUnitSidebarSlot>);

    expect(screen.queryByText('Sidebar sections')).not.toBeInTheDocument();
    expect(Widget.mock.calls[0][0]).toEqual(props);
  });
});
