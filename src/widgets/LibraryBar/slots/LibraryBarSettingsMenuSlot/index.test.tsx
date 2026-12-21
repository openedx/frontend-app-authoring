import { WidgetOperationTypes } from '@openedx/frontend-base';

import { useContentLibrary } from '@src/library-authoring/data/apiHooks';
import { useLibrarySettingsMenuItems } from '@src/widgets/LibraryBar/hooks';
import { addSlotOperations, initializeMocks, render, screen, userEvent } from '@src/testUtils';

import LibraryBarSettingsMenuSlot, { libraryBarSettingsMenuSlotId } from '.';

jest.mock('@src/widgets/LibraryBar/hooks', () => ({ useLibrarySettingsMenuItems: jest.fn() }));
jest.mock('@src/library-authoring/data/apiHooks', () => ({ useContentLibrary: jest.fn() }));

const mockLibrary = (data?: { canEditLibrary: boolean; }) => {
  jest.mocked(useContentLibrary).mockReturnValue({ data } as ReturnType<typeof useContentLibrary>);
};

describe('LibraryBarSettingsMenuSlot', () => {
  const props = { libraryId: 'lib:Axim:TEST' };

  beforeEach(() => {
    initializeMocks();
    mockLibrary({ canEditLibrary: true });
    jest.mocked(useLibrarySettingsMenuItems).mockReturnValue([{ href: '/library/x?sa=manage-team', title: 'Team' }]);
  });

  it('renders the Settings menu, with the built-in items for the library', async () => {
    render(<LibraryBarSettingsMenuSlot {...props} />);

    expect(useContentLibrary).toHaveBeenCalledWith(props.libraryId);
    expect(useLibrarySettingsMenuItems).toHaveBeenCalledWith(props.libraryId, false);
    const toggle = screen.getByRole('button', { name: 'Settings' });
    expect(toggle).toHaveAttribute('id', 'context-bar-settings-menu');
    await userEvent.click(toggle);
    expect(screen.getByRole('link', { name: 'Team' })).toHaveAttribute('href', '/library/x?sa=manage-team');
  });

  it.each([
    ['who cannot edit the library', { canEditLibrary: false }],
    ['while the library loads', undefined],
  ])('asks for the items of a read-only user %s', (_name, data) => {
    mockLibrary(data);
    render(<LibraryBarSettingsMenuSlot {...props} />);

    expect(useLibrarySettingsMenuItems).toHaveBeenCalledWith(props.libraryId, true);
  });

  it('renders nothing without items', () => {
    jest.mocked(useLibrarySettingsMenuItems).mockReturnValue([]);
    render(<LibraryBarSettingsMenuSlot {...props} />);

    expect(screen.queryByRole('button', { name: 'Settings' })).toBeNull();
  });

  it('passes its props to a widget that replaces the default content', async () => {
    const Widget = jest.fn<null, [object]>(() => null);
    addSlotOperations([{
      slotId: libraryBarSettingsMenuSlotId,
      id: 'org.example.widget',
      op: WidgetOperationTypes.REPLACE,
      relatedId: 'defaultContent',
      component: Widget,
    }]);

    render(<LibraryBarSettingsMenuSlot {...props} />);
    await userEvent.click(screen.getByRole('button', { name: 'Settings' }));

    expect(screen.queryByRole('link', { name: 'Team' })).toBeNull();
    expect(Widget.mock.calls[0][0]).toEqual(props);
  });
});
