import { WidgetOperationTypes } from '@openedx/frontend-base';

import type { XBlock } from '@src/data/types';
import { addSlotOperations, initializeMocks, render } from '@src/testUtils';

import CourseOutlineUnitCardExtraActionsSlot, { courseOutlineUnitCardExtraActionsSlotId } from '.';

describe('CourseOutlineUnitCardExtraActionsSlot', () => {
  const section = { id: 'section-1', displayName: 'Section 1', category: 'chapter' } as XBlock;
  const subsection = { id: 'subsection-1', displayName: 'Subsection 1', category: 'sequential' } as XBlock;
  const unit = { id: 'unit-1', displayName: 'Unit 1', category: 'vertical' } as XBlock;

  beforeEach(() => {
    initializeMocks();
  });

  it('renders nothing by default', () => {
    const { container } = render(
      <CourseOutlineUnitCardExtraActionsSlot unit={unit} section={section} subsection={subsection} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('passes its props to an appended widget', () => {
    const Widget = jest.fn<null, [object]>(() => null);
    addSlotOperations([{
      slotId: courseOutlineUnitCardExtraActionsSlotId,
      id: 'org.example.widget',
      op: WidgetOperationTypes.APPEND,
      component: Widget,
    }]);

    render(<CourseOutlineUnitCardExtraActionsSlot unit={unit} section={section} subsection={subsection} />);

    expect(Widget.mock.calls[0][0]).toEqual({ unit, section, subsection });
  });
});
