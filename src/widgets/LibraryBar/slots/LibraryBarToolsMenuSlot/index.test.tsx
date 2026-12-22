import { WidgetOperationTypes } from '@openedx/frontend-base';

import { useLibraryToolsMenuItems } from '@src/widgets/LibraryBar/hooks';
import { addSlotOperations, initializeMocks, render, screen, userEvent } from '@src/testUtils';

import LibraryBarToolsMenuSlot, { libraryBarToolsMenuSlotId } from '.';

jest.mock('@src/widgets/LibraryBar/hooks', () => ({ useLibraryToolsMenuItems: jest.fn() }));

describe('LibraryBarToolsMenuSlot', () => {
  const props = { libraryId: 'lib:Axim:TEST' };

  beforeEach(() => {
    initializeMocks();
    jest.mocked(useLibraryToolsMenuItems).mockReturnValue([{ href: '/library/x/backup', title: 'Back up' }]);
  });

  it('renders the Tools menu, with the built-in items for the library', async () => {
    render(<LibraryBarToolsMenuSlot {...props} />);

    expect(useLibraryToolsMenuItems).toHaveBeenCalledWith(props.libraryId);
    const toggle = screen.getByRole('button', { name: 'Tools' });
    expect(toggle).toHaveAttribute('id', 'context-bar-tools-menu');
    await userEvent.click(toggle);
    expect(screen.getByRole('link', { name: 'Back up' })).toHaveAttribute('href', '/library/x/backup');
  });

  it('renders nothing without items', () => {
    jest.mocked(useLibraryToolsMenuItems).mockReturnValue([]);
    render(<LibraryBarToolsMenuSlot {...props} />);

    expect(screen.queryByRole('button', { name: 'Tools' })).toBeNull();
  });

  it('passes its props to a widget that replaces the default content', async () => {
    const Widget = jest.fn<null, [object]>(() => null);
    addSlotOperations([{
      slotId: libraryBarToolsMenuSlotId,
      id: 'org.example.widget',
      op: WidgetOperationTypes.REPLACE,
      relatedId: 'defaultContent',
      component: Widget,
    }]);

    render(<LibraryBarToolsMenuSlot {...props} />);
    await userEvent.click(screen.getByRole('button', { name: 'Tools' }));

    expect(screen.queryByRole('link', { name: 'Back up' })).toBeNull();
    expect(Widget.mock.calls[0][0]).toEqual(props);
  });
});
