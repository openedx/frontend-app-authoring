import userEvent from '@testing-library/user-event';
import MockAdapter from 'axios-mock-adapter/types';

import {
  act,
  render as baseRender,
  screen,
  initializeMocks,
  waitFor,
} from '@src/testUtils';
import { ToastActionData } from '@src/generic/toast-context';
import { validateUserPermissions } from '@src/authz/data/api';
import { mockWaffleFlags } from '@src/data/apiHooks.mock';
import { getCmsOrigin } from '@src/generic/hooks/origins';

import IframePreviewLibraryXBlockChanges, { PreviewLibraryXBlockChanges, LibraryChangesMessageData } from '.';
import { messageTypes } from '../constants';
import { libraryBlockChangesUrl } from '../data/api';
import * as courseLibrariesApi from '@src/course-libraries/data/api';

const usageKey = 'block-v1:UNIX+UX1+2025_T3+type@unit+block@1';
const libraryKey = 'lib:org:lib1';
const defaultEventData: LibraryChangesMessageData = {
  displayName: 'Test block',
  downstreamBlockId: usageKey,
  upstreamBlockId: 'lct:org:lib1:unit:1',
  upstreamBlockVersionSynced: 1,
  isContainer: false,
  isLocallyModified: false,
  blockType: 'html',
};

const mockSendMessageToIframe = jest.fn();
jest.mock('@src/generic/hooks/context/hooks', () => ({
  useIframe: () => ({
    iframeRef: { current: { contentWindow: {} as HTMLIFrameElement } },
    setIframeRef: () => {},
    sendMessageToIframe: mockSendMessageToIframe,
  }),
}));
const render = async (eventData?: LibraryChangesMessageData) => {
  baseRender(<IframePreviewLibraryXBlockChanges />);
  const message = {
    data: {
      type: messageTypes.showXBlockLibraryChangesPreview,
      payload: eventData || defaultEventData,
    },
    origin: getCmsOrigin(),
  };
  // Dispatch showXBlockLibraryChangesPreview message event to open the preivew modal.
  act(() => {
    window.dispatchEvent(new MessageEvent('message', message));
  });
  // The actions are read-only until the permissions are loaded, so wait for them before interacting.
  await waitFor(() => {
    expect(screen.getByRole('button', { name: /^(Ignore changes|Keep course content)$/ })).toBeEnabled();
  });
};

let axiosMock: MockAdapter;
let mockShowToast: (message: string, action?: ToastActionData) => void;
let validateUserPermissionsMock: jest.SpiedFunction<typeof validateUserPermissions>;

const mockPermissions = (overrides = {}) =>
  validateUserPermissionsMock.mockResolvedValue({
    canManageLibraryUpdates: true,
    [libraryKey]: true,
    ...overrides,
  });

const mockLibrariesSummary = (summary: courseLibrariesApi.PublishableEntityLinkSummary[]) =>
  jest.spyOn(courseLibrariesApi, 'getEntityLinksSummaryByDownstreamContext').mockResolvedValue(summary);

describe('<IframePreviewLibraryXBlockChanges />', () => {
  beforeEach(() => {
    const mocks = initializeMocks();
    axiosMock = mocks.axiosMock;
    mockShowToast = mocks.mockShowToast;
    validateUserPermissionsMock = mocks.validateUserPermissionsMock;
    mockWaffleFlags({ enableAuthzCourseAuthoring: true });
    mockPermissions();
    mockLibrariesSummary([{
      upstreamContextKey: libraryKey,
      upstreamContextTitle: 'Library One',
      readyToSyncCount: 1,
      totalCount: 1,
      lastPublishedAt: '2025-05-02T20:20:44.989042Z',
    }]);
  });

  it('renders modal', async () => {
    await render();

    expect(await screen.findByText('Preview changes: Test block')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Accept changes' })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Ignore changes' })).toBeInTheDocument();
    expect(await screen.findByRole('tab', { name: 'New version' })).toBeInTheDocument();
    expect(await screen.findByRole('tab', { name: 'Old version' })).toBeInTheDocument();
  });

  it('ignores a preview message from another origin than the CMS\'s', async () => {
    baseRender(<IframePreviewLibraryXBlockChanges />);
    const dispatch = (origin: string) =>
      act(() => {
        window.dispatchEvent(
          new MessageEvent('message', {
            data: { type: messageTypes.showXBlockLibraryChangesPreview, payload: defaultEventData },
            origin,
          }),
        );
      });

    dispatch('http://attacker.example.org');
    expect(screen.queryByText('Preview changes: Test block')).not.toBeInTheDocument();

    dispatch(getCmsOrigin());
    expect(await screen.findByText('Preview changes: Test block')).toBeInTheDocument();
  });

  it('disables accept and ignore changes buttons with read-only tooltip when user lacks manage permission', async () => {
    mockPermissions({ canManageLibraryUpdates: false });

    const user = userEvent.setup();
    baseRender(
      <PreviewLibraryXBlockChanges
        blockData={defaultEventData}
        isModalOpen
        closeModal={jest.fn()}
        postChange={jest.fn()}
      />,
    );

    const acceptBtn = await screen.findByRole('button', { name: 'Accept changes' });
    expect(acceptBtn).toHaveAttribute('aria-disabled', 'true');
    const ignoreBtn = await screen.findByRole('button', { name: 'Ignore changes' });
    expect(ignoreBtn).toBeDisabled();

    await user.hover(acceptBtn.closest('span') ?? acceptBtn);
    expect(
      await screen.findByText(
        'Your role doesn\'t include permission to do this. Contact your org admin to request access',
      ),
    ).toBeInTheDocument();
  });

  it('shows a permission notice and disables actions when user cannot view the source library', async () => {
    mockPermissions({ [libraryKey]: false });

    const user = userEvent.setup();
    baseRender(
      <PreviewLibraryXBlockChanges
        blockData={defaultEventData}
        isModalOpen
        closeModal={jest.fn()}
        postChange={jest.fn()}
      />,
    );

    expect(
      await screen.findByText(
        'You do not have access to Library One library, so the new version cannot be shown.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Contact your org admin to request access\./)).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'New version' })).toBeInTheDocument();
    const acceptBtn = screen.getByRole('button', { name: 'Accept changes' });
    expect(acceptBtn).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', { name: 'Ignore changes' })).toBeDisabled();
    expect(validateUserPermissionsMock).toHaveBeenCalledWith({
      [libraryKey]: { action: 'content_libraries.view_library', scope: libraryKey },
    });

    await user.hover(acceptBtn.closest('span') ?? acceptBtn);
    expect(
      await screen.findByText(
        'Your role doesn\'t include permission to do this. Contact your org admin to request access',
      ),
    ).toBeInTheDocument();
  });

  it('shows only the permission notice for containers when user cannot view the source library', async () => {
    mockPermissions({ [libraryKey]: false });

    baseRender(
      <PreviewLibraryXBlockChanges
        blockData={{ ...defaultEventData, isContainer: true, blockType: 'unit' }}
        isModalOpen
        closeModal={jest.fn()}
        postChange={jest.fn()}
      />,
    );

    expect(
      await screen.findByText(
        'You do not have access to Library One library, so the new version cannot be shown.',
      ),
    )
      .toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Accept changes' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', { name: 'Ignore changes' })).toBeDisabled();
  });

  it('names the source library generically when its title is not available', async () => {
    mockPermissions({ [libraryKey]: false });
    mockLibrariesSummary([]);

    baseRender(
      <PreviewLibraryXBlockChanges
        blockData={defaultEventData}
        isModalOpen
        closeModal={jest.fn()}
        postChange={jest.fn()}
      />,
    );

    expect(
      await screen.findByText('You do not have access to the source library, so the new version cannot be shown.'),
    ).toBeInTheDocument();
  });

  it('renders default displayName for units with no displayName', async () => {
    await render({ ...defaultEventData, isContainer: true, displayName: '' });

    expect(await screen.findByText('Preview changes: Container')).toBeInTheDocument();
  });

  it('renders default displayName for components with no displayName', async () => {
    await render({ ...defaultEventData, displayName: '' });

    expect(await screen.findByText('Preview changes: Component')).toBeInTheDocument();
  });

  it('accept changes works', async () => {
    const user = userEvent.setup();
    axiosMock.onPost(libraryBlockChangesUrl(usageKey)).reply(200, {});
    await render();

    expect(await screen.findByText('Preview changes: Test block')).toBeInTheDocument();
    const acceptBtn = await screen.findByRole('button', { name: 'Accept changes' });
    await user.click(acceptBtn);
    await waitFor(() => {
      expect(mockSendMessageToIframe).toHaveBeenCalledWith(
        messageTypes.completeXBlockEditing,
        { locator: usageKey },
      );
      expect(axiosMock.history.post.length).toEqual(1);
      expect(axiosMock.history.post[0].url).toEqual(libraryBlockChangesUrl(usageKey));
    });
    expect(screen.queryByText('Preview changes: Test block')).not.toBeInTheDocument();
  });

  it('shows toast if accept changes fails', async () => {
    const user = userEvent.setup();
    axiosMock.onPost(libraryBlockChangesUrl(usageKey)).reply(500, {});
    await render();

    expect(await screen.findByText('Preview changes: Test block')).toBeInTheDocument();
    const acceptBtn = await screen.findByRole('button', { name: 'Accept changes' });
    await user.click(acceptBtn);
    await waitFor(() => {
      expect(axiosMock.history.post.length).toEqual(1);
      expect(axiosMock.history.post[0].url).toEqual(libraryBlockChangesUrl(usageKey));
    });
    expect(screen.queryByText('Preview changes: Test block')).not.toBeInTheDocument();
    expect(mockShowToast).toHaveBeenCalledWith('Failed to update component');
  });

  it('ignore changes works', async () => {
    const user = userEvent.setup();
    axiosMock.onDelete(libraryBlockChangesUrl(usageKey)).reply(200, {});
    await render();

    expect(await screen.findByText('Preview changes: Test block')).toBeInTheDocument();
    const ignoreBtn = await screen.findByRole('button', { name: 'Ignore changes' });
    await user.click(ignoreBtn);
    const ignoreConfirmBtn = await screen.findByRole('button', { name: 'Ignore' });
    await user.click(ignoreConfirmBtn);
    await waitFor(() => {
      expect(mockSendMessageToIframe).toHaveBeenCalledWith(
        messageTypes.completeXBlockEditing,
        { locator: usageKey },
      );
      expect(axiosMock.history.delete.length).toEqual(1);
      expect(axiosMock.history.delete[0].url).toEqual(libraryBlockChangesUrl(usageKey));
    });
    expect(screen.queryByText('Preview changes: Test block')).not.toBeInTheDocument();
  });

  it('should render modal of text with local changes', async () => {
    await render({ ...defaultEventData, isLocallyModified: true });

    expect(await screen.findByText('Preview changes: Test block')).toBeInTheDocument();

    expect(screen.getByText('This library content has local edits.')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Update to published library content' })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Keep course content' })).toBeInTheDocument();
    expect(await screen.findByRole('tab', { name: 'Course content' })).toBeInTheDocument();
    expect(await screen.findByRole('tab', { name: 'Published library content' })).toBeInTheDocument();
  });

  it('update changes works', async () => {
    const user = userEvent.setup();
    axiosMock.onPost(libraryBlockChangesUrl(usageKey)).reply(200, {});
    await render({ ...defaultEventData, isLocallyModified: true });

    expect(await screen.findByText('Preview changes: Test block')).toBeInTheDocument();
    const acceptBtn = await screen.findByRole('button', { name: 'Update to published library content' });
    await user.click(acceptBtn);
    const confirmBtn = await screen.findByRole('button', { name: 'Discard local edits and update' });
    await user.click(confirmBtn);

    await waitFor(() => {
      expect(mockSendMessageToIframe).toHaveBeenCalledWith(
        messageTypes.completeXBlockEditing,
        { locator: usageKey },
      );
      expect(axiosMock.history.post.length).toEqual(1);
      expect(axiosMock.history.post[0].url).toEqual(libraryBlockChangesUrl(usageKey));
    });
    expect(screen.queryByText('Preview changes: Test block')).not.toBeInTheDocument();
  });

  it('keep changes work', async () => {
    const user = userEvent.setup();
    axiosMock.onDelete(libraryBlockChangesUrl(usageKey)).reply(200, {});
    await render({ ...defaultEventData, isLocallyModified: true });

    expect(await screen.findByText('Preview changes: Test block')).toBeInTheDocument();
    const ignoreBtn = await screen.findByRole('button', { name: 'Keep course content' });
    await user.click(ignoreBtn);
    const ignoreConfirmBtn = (await screen.findAllByRole('button', { name: 'Keep course content' }))[0];
    await user.click(ignoreConfirmBtn);
    await waitFor(() => {
      expect(mockSendMessageToIframe).toHaveBeenCalledWith(
        messageTypes.completeXBlockEditing,
        { locator: usageKey },
      );
      expect(axiosMock.history.delete.length).toEqual(1);
      expect(axiosMock.history.delete[0].url).toEqual(libraryBlockChangesUrl(usageKey));
    });
    expect(screen.queryByText('Preview changes: Test block')).not.toBeInTheDocument();
  });
});
