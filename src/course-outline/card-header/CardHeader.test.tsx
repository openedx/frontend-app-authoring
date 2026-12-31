import { setConfig, getConfig } from '@edx/frontend-platform';

import { ITEM_BADGE_STATUS } from '@src/course-outline/constants';
import {
  fireEvent,
  screen,
  userEvent,
  waitFor,
} from '@src/testUtils';
import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import { mockWaffleFlags } from '@src/data/apiHooks.mock';
import { courseId } from '@src/schedule-and-details/__mocks__/courseDetails';
import { renderCard, setupCardTestMocks } from '../__mocks__/testSetup';
import CardHeader from './CardHeader';
import TitleButton from './TitleButton';
import messages from './messages';

const onExpandMock = jest.fn();

const onClickPublishMock = jest.fn();
const onClickDeleteMock = jest.fn();
const onClickUnlinkMock = jest.fn();
const onClickDuplicateMock = jest.fn();
const onClickConfigureMock = jest.fn();
const onClickMoveUpMock = jest.fn();
const onClickMoveDownMock = jest.fn();
const closeFormMock = jest.fn();

const mockGetTagsCount = jest.fn();

jest.mock('@src/generic/data/api', () => ({
  ...jest.requireActual('@src/generic/data/api'),
  getTagsCount: () => mockGetTagsCount(),
}));

const useUpdateCourseBlockNameMock = { mutateAsync: jest.fn(), mutate: jest.fn(), isPending: false };
jest.mock('@src/course-outline/data/apiHooks', () => ({
  ...jest.requireActual('@src/course-outline/data/apiHooks'),
  useUpdateCourseBlockName: () => useUpdateCourseBlockNameMock,
}));

const cardHeaderProps = {
  title: 'Some title',
  status: ITEM_BADGE_STATUS.live,
  cardId: '12345',
  hasChanges: false,
  renameSectionId: 'sec-1',
  onClickPublish: onClickPublishMock,
  onEditSubmit: jest.fn(),
  closeForm: closeFormMock,
  isDisabledEditField: false,
  onClickDelete: onClickDeleteMock,
  onClickUnlink: onClickUnlinkMock,
  onClickDuplicate: onClickDuplicateMock,
  onClickConfigure: onClickConfigureMock,
  onClickMoveUp: onClickMoveUpMock,
  onClickMoveDown: onClickMoveDownMock,
  isSequential: true,
  namePrefix: 'subsection',
  actions: {
    draggable: true,
    childAddable: true,
    deletable: true,
    duplicable: true,
    unlinkable: true,
  },
};

let validateUserPermissionsMock;

/**
 * Authz is only consulted when its waffle flag is on; with the flag off every permission is
 * granted, so the flag is only enabled when a test denies one of them.
 */
const mockPermissions = (overrides: Record<string, boolean> = {}) => {
  const permissions = {
    canEditCourseContent: true,
    canManageTags: true,
    canManagePagesAndResources: true,
    ...overrides,
  };
  mockWaffleFlags({ enableAuthzCourseAuthoring: Object.values(permissions).some((allowed) => !allowed) });
  validateUserPermissionsMock.mockResolvedValue(permissions);
};

const renderComponent = (props?: object, entry = '/') => {
  const titleComponent = (
    <TitleButton
      isExpanded
      title={cardHeaderProps.title}
      onTitleClick={onExpandMock}
      namePrefix={cardHeaderProps.namePrefix}
      {...props}
    />
  );

  return renderCard(
    <CardHeader
      {...cardHeaderProps}
      titleComponent={titleComponent}
      {...props}
    />,
    {
      path: '/',
      routerProps: {
        initialEntries: [entry],
      },
      extraWrapper: ({ children }) => (
        <CourseAuthoringProvider courseId={courseId}>
          {children}
        </CourseAuthoringProvider>
      ),
    },
  );
};

describe('<CardHeader />', () => {
  beforeEach(() => {
    const mocks = setupCardTestMocks();
    validateUserPermissionsMock = mocks.validateUserPermissionsMock;
    mockPermissions();
    useUpdateCourseBlockNameMock.isPending = false;
    useUpdateCourseBlockNameMock.mutate.mockClear();
    useUpdateCourseBlockNameMock.mutateAsync.mockClear();
  });

  it('render CardHeader component correctly', async () => {
    renderComponent();

    expect(await screen.findByText(cardHeaderProps.title)).toBeInTheDocument();
    expect(await screen.findByTestId('subsection-card-header__expanded-btn')).toBeInTheDocument();
    expect(await screen.findByTestId('subsection-card-header__menu')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByTestId('edit field')).not.toBeInTheDocument();
    });
  });

  it('render status badge as live', async () => {
    renderComponent();
    expect(await screen.findByText(messages.statusBadgeLive.defaultMessage)).toBeInTheDocument();
  });

  it('render status badge as published_not_live', async () => {
    renderComponent({
      ...cardHeaderProps,
      status: ITEM_BADGE_STATUS.publishedNotLive,
    });

    expect(await screen.findByText(messages.statusBadgePublishedNotLive.defaultMessage)).toBeInTheDocument();
  });

  it('render status badge as staff_only', async () => {
    renderComponent({
      ...cardHeaderProps,
      status: ITEM_BADGE_STATUS.staffOnly,
    });

    expect(await screen.findByText(messages.statusBadgeStaffOnly.defaultMessage)).toBeInTheDocument();
  });

  it('render status badge as draft', async () => {
    renderComponent({
      ...cardHeaderProps,
      status: ITEM_BADGE_STATUS.draft,
    });

    expect(await screen.findByText(messages.statusBadgeDraft.defaultMessage)).toBeInTheDocument();
  });

  it('check publish menu item is disabled when subsection status is live or published not live and it has no changes', async () => {
    const user = userEvent.setup();
    renderComponent({
      ...cardHeaderProps,
      status: ITEM_BADGE_STATUS.publishedNotLive,
    });

    const menuButton = await screen.findByTestId('subsection-card-header__menu-button');
    await user.click(menuButton);
    expect(await screen.findByText(messages.menuPublish.defaultMessage)).toHaveAttribute('aria-disabled', 'true');
  });

  it('check publish menu item is enabled when subsection status is live or published not live and it has changes', async () => {
    const user = userEvent.setup();
    renderComponent({
      ...cardHeaderProps,
      status: ITEM_BADGE_STATUS.publishedNotLive,
      hasChanges: true,
    });

    const menuButton = await screen.findByTestId('subsection-card-header__menu-button');
    await user.click(menuButton);
    expect(await screen.findByText(messages.menuPublish.defaultMessage)).not.toHaveAttribute('aria-disabled');
  });

  it('calls handleExpanded when button is clicked', async () => {
    const user = userEvent.setup();
    renderComponent();

    const expandButton = await screen.findByTestId('subsection-card-header__expanded-btn');
    await user.click(expandButton);
    expect(onExpandMock).toHaveBeenCalled();
  });

  it('calls onClickPublish when item is clicked', async () => {
    const user = userEvent.setup();
    renderComponent({
      ...cardHeaderProps,
      status: ITEM_BADGE_STATUS.draft,
    });

    const menuButton = await screen.findByTestId('subsection-card-header__menu-button');
    await user.click(menuButton);

    const publishMenuItem = await screen.findByText(messages.menuPublish.defaultMessage);
    await user.click(publishMenuItem);
    expect(onClickPublishMock).toHaveBeenCalled();
  });

  it('only shows Manage tags menu if the waffle flag is enabled', async () => {
    const user = userEvent.setup();
    setConfig({
      ...getConfig(),
      ENABLE_TAGGING_TAXONOMY_PAGES: 'false',
    });
    renderComponent();
    const menuButton = await screen.findByTestId('subsection-card-header__menu-button');
    await user.click(menuButton);

    expect(screen.queryByText(messages.menuManageTags.defaultMessage)).not.toBeInTheDocument();
  });

  it('shows ContentTagsDrawer when the menu is clicked', async () => {
    const user = userEvent.setup();
    setConfig({
      ...getConfig(),
      ENABLE_TAGGING_TAXONOMY_PAGES: 'true',
    });
    renderComponent();
    const menuButton = await screen.findByTestId('subsection-card-header__menu-button');
    await user.click(menuButton);

    const manageTagsMenuItem = await screen.findByText(messages.menuManageTags.defaultMessage);
    await user.click(manageTagsMenuItem);

    // Check if the drawer is open
    expect(screen.getAllByText('Manage tags').length).toBe(1);
  });

  it('calls onClickMenu when the edit button is clicked', async () => {
    const user = userEvent.setup();
    renderComponent();

    const editButton = await screen.findByTestId('subsection-edit-button');
    await user.click(editButton);
  });

  it('check is field visible when edit is clicked', async () => {
    const user = userEvent.setup();
    renderComponent();

    const editButton = await screen.findByTestId('subsection-edit-button');
    await user.click(editButton);
    expect(await screen.findByTestId('subsection-edit-field')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByTestId('subsection-card-header__expanded-btn')).not.toBeInTheDocument();
      expect(screen.queryByTestId('edit-button')).not.toBeInTheDocument();
    });
  });

  /** Open the edit form and return the edit field + a user instance. */
  async function openEdit() {
    const user = userEvent.setup();
    const button = await screen.findByTestId('subsection-edit-button');
    await user.click(button);
    const field = await screen.findByTestId('subsection-edit-field');
    return { user, field };
  }

  it('pressing Escape cancels rename without triggering onBlur save', async () => {
    renderComponent();
    const { user, field } = await openEdit();

    // Type a new name
    await user.clear(field);
    await user.type(field, 'Cancelled name');

    // Press Escape to cancel
    await user.keyboard('{Escape}');

    // Form should close, original title reappears
    await waitFor(() => {
      expect(screen.queryByTestId('subsection-edit-field')).not.toBeInTheDocument();
    });
    expect(screen.getByText(cardHeaderProps.title)).toBeInTheDocument();

    // Mutation should NOT have been called (neither mutate nor mutateAsync)
    expect(useUpdateCourseBlockNameMock.mutate).not.toHaveBeenCalled();
    expect(useUpdateCourseBlockNameMock.mutateAsync).not.toHaveBeenCalled();

    // Re-open the form and submit to prove cancelling doesn't block future saves
    const { field: field2 } = await openEdit();
    await user.clear(field2);
    await user.type(field2, 'Valid saved name');
    await user.keyboard('{Enter}');

    // Mutation should have been called with the new name
    await waitFor(() => {
      expect(useUpdateCourseBlockNameMock.mutate).toHaveBeenCalledWith(
        expect.objectContaining({ displayName: 'Valid saved name' }),
        expect.any(Object),
      );
    });
  });

  it('click-away blur on edited field triggers save mutation', async () => {
    renderComponent();
    const { user, field } = await openEdit();

    // Type a new name
    await user.clear(field);
    await user.type(field, 'Blur saved name');

    // Click outside the input to trigger real blur (pointerdown + blur)
    const header = await screen.findByTestId('subsection-card-header');
    await user.click(header);

    // Mutation should have been called with the new name
    await waitFor(() => {
      expect(useUpdateCourseBlockNameMock.mutate).toHaveBeenCalledWith(
        expect.objectContaining({ displayName: 'Blur saved name' }),
        expect.any(Object),
      );
    });
  });

  it('phantom blur with relatedTarget null closes form without mutation', async () => {
    renderComponent();
    const { field } = await openEdit();

    // fireEvent.change avoids the document-level pointerdown that userEvent triggers,
    // ensuring hasPointerInteractionRef stays false so the phantom blur guard fires.
    fireEvent.change(field, { target: { value: 'Phantom name' } });
    fireEvent.blur(field, { relatedTarget: null });

    await waitFor(() => {
      expect(screen.queryByTestId('subsection-edit-field')).not.toBeInTheDocument();
    });
    expect(useUpdateCourseBlockNameMock.mutate).not.toHaveBeenCalled();
    expect(useUpdateCourseBlockNameMock.mutateAsync).not.toHaveBeenCalled();
  });

  it('phantom blur with relatedTarget document.body closes form without mutation', async () => {
    renderComponent();
    const { field } = await openEdit();

    // fireEvent.change avoids the document-level pointerdown that userEvent triggers,
    // ensuring hasPointerInteractionRef stays false so the phantom blur guard fires.
    fireEvent.change(field, { target: { value: 'Phantom body name' } });
    fireEvent.blur(field, { relatedTarget: document.body });

    await waitFor(() => {
      expect(screen.queryByTestId('subsection-edit-field')).not.toBeInTheDocument();
    });
    expect(useUpdateCourseBlockNameMock.mutate).not.toHaveBeenCalled();
    expect(useUpdateCourseBlockNameMock.mutateAsync).not.toHaveBeenCalled();
  });

  it('escape via window listener then blur closes form without mutation', async () => {
    renderComponent();
    const { field } = await openEdit();

    // fireEvent.change avoids document-level pointerdown.
    fireEvent.change(field, { target: { value: 'Escaped name' } });

    // Provide a valid relatedTarget to bypass the phantom blur guard.
    const target = document.createElement('button');
    document.body.appendChild(target);

    // Register AFTER component mount so useEscapeClick listener fires first
    // (sets escapeCancelledRef), then our listener fires blur while the input
    // is still mounted (React hasn't flushed closeForm's state update yet).
    const blurFiringListener = () => fireEvent.blur(field, { relatedTarget: target });
    window.addEventListener('keydown', blurFiringListener);

    try {
      fireEvent.keyDown(window, { key: 'Escape' });

      await waitFor(() => {
        expect(screen.queryByTestId('subsection-edit-field')).not.toBeInTheDocument();
      });
      expect(useUpdateCourseBlockNameMock.mutate).not.toHaveBeenCalled();
      expect(useUpdateCourseBlockNameMock.mutateAsync).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener('keydown', blurFiringListener);
      document.body.removeChild(target);
    }
  });

  it('check editing is enabled when isDisabledEditField is false', async () => {
    const user = userEvent.setup();
    renderComponent({ ...cardHeaderProps });

    expect(screen.getByTestId('subsection-edit-button')).toBeEnabled();

    // Ensure menu items related to editing are enabled
    const menuButton = screen.getByTestId('subsection-card-header__menu-button');
    await user.click(menuButton);
    expect(await screen.findByTestId('subsection-card-header__menu-configure-button')).not.toHaveAttribute(
      'aria-disabled',
    );
    expect(await screen.findByTestId('subsection-card-header__menu-manage-tags-button')).not.toHaveAttribute(
      'aria-disabled',
    );
  });

  it('check editing is disabled when saving is in progress', async () => {
    setConfig({
      ...getConfig(),
      ENABLE_TAGGING_TAXONOMY_PAGES: 'true',
    });
    useUpdateCourseBlockNameMock.isPending = true;
    const user = userEvent.setup();
    renderComponent();

    expect(await screen.findByLabelText('Rename')).toBeDisabled();

    // Ensure menu items related to editing are disabled
    const menuButton = await screen.findByTestId('subsection-card-header__menu-button');
    await user.click(menuButton);
    expect(await screen.findByText('Configure')).toHaveAttribute('aria-disabled', 'true');
    expect(await screen.findByText('Manage tags')).toHaveAttribute('aria-disabled', 'true');
  });

  it('calls onClickDelete when item is clicked', async () => {
    const user = userEvent.setup();
    renderComponent();

    const menuButton = await screen.findByTestId('subsection-card-header__menu-button');
    await user.click(menuButton);
    const deleteMenuItem = await screen.findByText(messages.menuDelete.defaultMessage);
    await user.click(deleteMenuItem);
    expect(onClickDeleteMock).toHaveBeenCalledTimes(1);
  });

  it('calls onClickUnlink when item is clicked', async () => {
    const user = userEvent.setup();
    renderComponent();

    const menuButton = await screen.findByTestId('subsection-card-header__menu-button');
    await user.click(menuButton);
    const unlinkMenuItem = await screen.findByText(messages.menuUnlink.defaultMessage);
    await user.click(unlinkMenuItem);
    expect(onClickUnlinkMock).toHaveBeenCalledTimes(1);
  });

  it('calls onClickDuplicate when item is clicked', async () => {
    const user = userEvent.setup();
    renderComponent();

    const menuButton = await screen.findByTestId('subsection-card-header__menu-button');
    await user.click(menuButton);

    const duplicateMenuItem = await screen.findByText(messages.menuDuplicate.defaultMessage);
    await user.click(duplicateMenuItem);
    expect(onClickDuplicateMock).toHaveBeenCalled();
  });

  it('check if proctoringExamConfigurationLink is visible', async () => {
    const user = userEvent.setup();
    renderComponent({
      ...cardHeaderProps,
      proctoringExamConfigurationLink: 'proctoringlink',
      isSequential: true,
    });

    const menuButton = await screen.findByTestId('subsection-card-header__menu-button');
    await user.click(menuButton);

    const element = await screen.findByText(messages.menuProctoringLinkText.defaultMessage);
    expect(element).toBeInTheDocument();
    expect(element.getAttribute('href')).toBe(`${getConfig().STUDIO_BASE_URL}/proctoringlink`);
  });

  it('hides proctoringExamConfigurationLink when the user cannot manage pages and resources', async () => {
    const user = userEvent.setup();
    mockPermissions({ canManagePagesAndResources: false });
    renderComponent({
      ...cardHeaderProps,
      proctoringExamConfigurationLink: 'proctoringlink',
      isSequential: true,
    });

    const menuButton = await screen.findByTestId('subsection-card-header__menu-button');
    await user.click(menuButton);

    expect(await screen.findByText(messages.menuDuplicate.defaultMessage)).toBeInTheDocument();
    expect(screen.queryByText(messages.menuProctoringLinkText.defaultMessage)).not.toBeInTheDocument();
  });

  it('check if proctoringExamConfigurationLink is absolute', async () => {
    const user = userEvent.setup();
    renderComponent({
      ...cardHeaderProps,
      proctoringExamConfigurationLink: 'http://localhost:9000/proctoringlink',
      isSequential: true,
    });

    const menuButton = await screen.findByTestId('subsection-card-header__menu-button');
    await user.click(menuButton);

    const element = await screen.findByText(messages.menuProctoringLinkText.defaultMessage);
    expect(element).toBeInTheDocument();
    expect(element.getAttribute('href')).toBe('http://localhost:9000/proctoringlink');
  });

  it('check if discussion enabled badge is visible', async () => {
    renderComponent({
      ...cardHeaderProps,
      isVertical: true,
      discussionEnabled: true,
      discussionsSettings: {
        providerType: 'openedx',
        enableGradedUnits: true,
      },
      parentInfo: {
        isTimeLimited: false,
        graded: false,
      },
    });

    expect(screen.queryByText(messages.discussionEnabledBadgeText.defaultMessage)).toBeInTheDocument();
  });

  it('should render tag count if is not zero and the waffle flag is enabled', async () => {
    setConfig({
      ...getConfig(),
      ENABLE_TAGGING_TAXONOMY_PAGES: 'true',
    });
    mockGetTagsCount.mockResolvedValue({ 12345: 17 });
    renderComponent();
    expect(await screen.findByText('17')).toBeInTheDocument();
  });

  it('shouldn render tag count if the waffle flag is disabled', async () => {
    setConfig({
      ...getConfig(),
      ENABLE_TAGGING_TAXONOMY_PAGES: 'false',
    });
    mockGetTagsCount.mockResolvedValue({ 12345: 17 });
    renderComponent();
    expect(screen.queryByText('17')).not.toBeInTheDocument();
  });

  it('should not render tag count if is zero', () => {
    setConfig({
      ...getConfig(),
      ENABLE_TAGGING_TAXONOMY_PAGES: 'true',
    });
    mockGetTagsCount.mockResolvedValue({ 12345: 0 });
    renderComponent();
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });

  it('hides Manage tags menu item and tag count when canManageTags is false', async () => {
    const user = userEvent.setup();
    setConfig({
      ...getConfig(),
      ENABLE_TAGGING_TAXONOMY_PAGES: 'true',
    });
    mockGetTagsCount.mockResolvedValue({ 12345: 17 });
    mockPermissions({ canManageTags: false });
    renderComponent();

    // Wait until the permissions have resolved and the menu is available.
    const menuButton = await screen.findByRole('button', { name: `Actions for ${cardHeaderProps.title}` });

    // Tag count is not rendered
    expect(screen.queryByText('17')).not.toBeInTheDocument();

    // Manage tags menu item is not rendered
    await user.click(menuButton);
    expect(await screen.findByText(messages.menuConfigure.defaultMessage)).toBeInTheDocument();
    expect(screen.queryByText(messages.menuManageTags.defaultMessage)).not.toBeInTheDocument();
  });

  it('should render sync button when is ready to sync', async () => {
    const user = userEvent.setup();
    const mockClickSync = jest.fn();

    renderComponent({
      readyToSync: true,
      onClickSync: mockClickSync,
    });

    const syncButton = screen.getByRole('button', { name: /update available - click to sync/i });
    expect(syncButton).toBeInTheDocument();
    await user.click(syncButton);

    expect(mockClickSync).toHaveBeenCalled();
  });

  [null, undefined].forEach((unlinkable) => (
    it(`should not render unlink button if unlinkable action is ${unlinkable}`, async () => {
      const user = userEvent.setup();
      renderComponent({
        ...cardHeaderProps,
        actions: {
          ...cardHeaderProps.actions,
          unlinkable,
        },
      });

      const menuButton = await screen.findByTestId('subsection-card-header__menu-button');
      await user.click(menuButton);

      expect(screen.queryByText(messages.menuUnlink.defaultMessage)).not.toBeInTheDocument();
    })
  ));

  it('should render unlink button disabled if unlinkable action is False', async () => {
    const user = userEvent.setup();
    renderComponent({
      ...cardHeaderProps,
      actions: {
        ...cardHeaderProps.actions,
        unlinkable: false,
      },
    });
    const menuButton = await screen.findByTestId('subsection-card-header__menu-button');
    await user.click(menuButton);

    const unlinkMenuItem = await screen.findByText(messages.menuUnlink.defaultMessage);
    expect(unlinkMenuItem).toBeInTheDocument();
    expect(unlinkMenuItem).toHaveAttribute('aria-disabled', 'true');
  });

  it('should render unlink button disabled if unlinkable action is False', async () => {
    const user = userEvent.setup();
    renderComponent({
      ...cardHeaderProps,
      actions: {
        ...cardHeaderProps.actions,
        unlinkable: true,
      },
    });
    const menuButton = await screen.findByTestId('subsection-card-header__menu-button');
    await user.click(menuButton);

    const unlinkMenuItem = await screen.findByText(messages.menuUnlink.defaultMessage);
    await user.click(unlinkMenuItem);
    expect(onClickUnlinkMock).toHaveBeenCalled();
  });

  it('actions menu button has an accessible name that includes the card title', async () => {
    renderComponent();
    const menuButton = await screen.findByTestId('subsection-card-header__menu-button');
    expect(menuButton).toHaveAttribute('aria-label', `Actions for ${cardHeaderProps.title}`);
  });

  describe('canEditCourseContent permission', () => {
    it('renders the rename button and actions menu when canEditCourseContent is true', async () => {
      mockPermissions();
      renderComponent();

      expect(await screen.findByTestId('subsection-edit-button')).toBeInTheDocument();
      expect(await screen.findByTestId('subsection-card-header__menu')).toBeInTheDocument();
    });

    it('does not render the rename button when canEditCourseContent is false', async () => {
      mockPermissions({ canEditCourseContent: false });
      renderComponent();

      expect(await screen.findByText(cardHeaderProps.title)).toBeInTheDocument();
      expect(screen.queryByTestId('subsection-edit-button')).not.toBeInTheDocument();
    });

    it('does not render the actions menu when canEditCourseContent is false', async () => {
      mockPermissions({ canEditCourseContent: false });
      renderComponent();

      expect(await screen.findByText(cardHeaderProps.title)).toBeInTheDocument();
      expect(screen.queryByTestId('subsection-card-header__menu')).not.toBeInTheDocument();
      expect(screen.queryByTestId('subsection-card-header__menu-button')).not.toBeInTheDocument();
    });
  });
});
