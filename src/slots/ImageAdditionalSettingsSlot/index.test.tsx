import { WidgetOperationTypes } from '@openedx/frontend-base';

import { addSlotOperations, initializeMocks, render } from '@src/testUtils';

import ImageAdditionalSettingsSlot, { imageAdditionalSettingsSlotId } from '.';

describe('ImageAdditionalSettingsSlot', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('renders nothing by default', () => {
    const { container } = render(<ImageAdditionalSettingsSlot />);

    expect(container).toBeEmptyDOMElement();
  });

  it('passes no props to an appended widget', () => {
    const Widget = jest.fn<null, [object]>(() => null);
    addSlotOperations([{
      slotId: imageAdditionalSettingsSlotId,
      id: 'org.example.widget',
      op: WidgetOperationTypes.APPEND,
      component: Widget,
    }]);

    render(<ImageAdditionalSettingsSlot />);

    expect(Widget.mock.calls[0][0]).toEqual({});
  });
});
