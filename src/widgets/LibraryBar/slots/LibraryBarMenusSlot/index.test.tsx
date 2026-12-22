import { WidgetOperationTypes } from '@openedx/frontend-base';

import { addSlotOperations, initializeMocks, render, screen } from '@src/testUtils';

import LibraryBarMenusSlot, { libraryBarMenusSlotId } from '.';

describe('LibraryBarMenusSlot', () => {
  const props = { libraryId: 'lib:Axim:TEST' };

  beforeEach(() => {
    initializeMocks();
  });

  it('renders nothing of its own: the library bar adds the menus', () => {
    const { container } = render(<LibraryBarMenusSlot {...props} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('passes its props to the widgets added to it', () => {
    const Widget = jest.fn<JSX.Element, [object]>(() => <span>My menu</span>);
    addSlotOperations([{
      slotId: libraryBarMenusSlotId,
      id: 'org.example.widget',
      op: WidgetOperationTypes.APPEND,
      component: Widget,
    }]);

    render(<LibraryBarMenusSlot {...props} />);

    expect(screen.getByText('My menu')).toBeInTheDocument();
    expect(Widget.mock.calls[0][0]).toEqual(props);
  });
});
