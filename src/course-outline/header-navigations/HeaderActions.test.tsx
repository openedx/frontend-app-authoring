import { userEvent } from '@testing-library/user-event';
import {
  fireEvent,
  screen,
} from '@src/testUtils';

import { renderCard, setupCardTestMocks } from '../__mocks__/testSetup';
import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import messages from './messages';
import HeaderActions, { HeaderActionsProps } from './HeaderActions';

const headerNavigationsActions = {
  handleNewSection: jest.fn(),
  handleReIndex: jest.fn(),
  handleExpandAll: jest.fn(),
  lmsLink: '',
};

const courseActions = {
  draggable: true,
  childAddable: true,
  deletable: true,
  duplicable: true,
};

const setCurrentPageKeyMock = jest.fn();
const toggleMock = jest.fn();
let sidebarOverrides: Record<string, unknown> = {};

jest.mock('../outline-sidebar/OutlineSidebarContext', () => ({
  ...jest.requireActual('../outline-sidebar/OutlineSidebarContext'),
  useOutlineSidebarContext: () => ({
    ...jest.requireActual('../outline-sidebar/OutlineSidebarContext').useOutlineSidebarContext(),
    setCurrentPageKey: setCurrentPageKeyMock,
    toggle: toggleMock,
    ...sidebarOverrides,
  }),
}));

const renderComponent = (props?: Partial<HeaderActionsProps>) =>
  renderCard(
    <HeaderActions
      courseActions={courseActions}
      headerNavigationsActions={headerNavigationsActions}
      isReIndexShow
      isDisabledReindexButton
      {...props}
    />,
    {
      extraWrapper: ({ children }) => (
        <CourseAuthoringProvider courseId="1">
          {children}
        </CourseAuthoringProvider>
      ),
    },
  );

describe('<HeaderActions />', () => {
  beforeEach(() => {
    setupCardTestMocks();
    sidebarOverrides = {};
  });

  it('render HeaderActions component correctly', async () => {
    renderComponent();

    expect(await screen.findByRole('button', { name: messages.addButton.defaultMessage })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: messages.viewLiveButton.defaultMessage })).toBeInTheDocument();
  });

  it('calls the correct handlers when clicking buttons', async () => {
    renderComponent();

    const addButton = await screen.findByRole('button', { name: messages.addButton.defaultMessage });
    fireEvent.click(addButton);
    expect(setCurrentPageKeyMock).toHaveBeenCalledWith('add');
  });

  it('disables new section button if course outline fetch fails', async () => {
    renderComponent({
      errors: { outlineIndexApi: { data: 'some error', type: 'serverError' } },
    });

    expect(await screen.findByRole('button', { name: messages.addButton.defaultMessage })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: messages.addButton.defaultMessage })).toBeDisabled();
  });

  it('should show course info on click', async () => {
    sidebarOverrides = { currentPageKey: 'add' };
    renderComponent();

    await userEvent.click(screen.getByRole('button', { name: 'Course info' }));

    expect(setCurrentPageKeyMock).toHaveBeenCalledWith('info');
    expect(toggleMock).not.toHaveBeenCalled();
  });

  it('should close the sidebar when clicking course info while it is already shown', async () => {
    sidebarOverrides = { isOpen: true, currentPageKey: 'info' };
    renderComponent();

    await userEvent.click(screen.getByRole('button', { name: 'Course info' }));

    expect(toggleMock).toHaveBeenCalledTimes(1);
    expect(setCurrentPageKeyMock).not.toHaveBeenCalled();
  });

  it('should close the sidebar when clicking add while it is already shown', async () => {
    sidebarOverrides = { isOpen: true, currentPageKey: 'add' };
    renderComponent();

    await userEvent.click(screen.getByRole('button', { name: messages.addButton.defaultMessage }));

    expect(toggleMock).toHaveBeenCalledTimes(1);
    expect(setCurrentPageKeyMock).not.toHaveBeenCalled();
  });

  it('should open the sidebar when clicking course info while it is closed', async () => {
    sidebarOverrides = { isOpen: false, currentPageKey: 'info' };
    renderComponent();

    await userEvent.click(screen.getByRole('button', { name: 'Course info' }));

    expect(setCurrentPageKeyMock).toHaveBeenCalledWith('info');
    expect(toggleMock).not.toHaveBeenCalled();
  });

  it('render reindex button and call the correct handlers when clicking', async () => {
    renderComponent({
      isReIndexShow: true,
      isDisabledReindexButton: false,
    });

    const reindexButton = await screen.findByRole('button', { name: messages.reindexButton.defaultMessage });
    expect(reindexButton).toBeInTheDocument();

    fireEvent.click(reindexButton);
    expect(headerNavigationsActions.handleReIndex).toHaveBeenCalledTimes(1);
  });

  it('render reindex button when isDisabledReindexButton is true', async () => {
    renderComponent({
      isReIndexShow: true,
      isDisabledReindexButton: true,
    });

    expect(await screen.findByRole('button', { name: messages.reindexButton.defaultMessage })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: messages.reindexButton.defaultMessage })).toBeDisabled();
  });

  it('hide reindex button', async () => {
    renderComponent({
      isReIndexShow: false,
    });

    expect(screen.queryByRole('button', { name: messages.reindexButton.defaultMessage })).not.toBeInTheDocument();
  });
});
