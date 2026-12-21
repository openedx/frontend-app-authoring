import type MockAdapter from 'axios-mock-adapter';
import { mergeAppConfig, mergeSiteConfig } from '@openedx/frontend-base';

import {
  addTestApp,
  fireEvent,
  render as baseRender,
  screen,
  waitFor,
  initializeMocks,
} from '@src/testUtils';
import { validateUserPermissions } from '@src/authz/data/api';
import { mockContentLibrary } from '../data/api.mocks';
import { getCommitLibraryChangesUrl } from '../data/api';
import { LibraryProvider } from '../common/context/LibraryContext';
import LibraryInfo from './LibraryInfo';
import { adminConsoleRole, appId } from '@src/constants';
import * as apiHooks from '../data/apiHooks';

const {
  libraryId: mockLibraryId,
  libraryIdReadOnly,
  libraryDraftWithoutUser,
  libraryNoDraftDate,
  libraryNoDraftNoCrateDate,
  libraryUnpublishedChanges,
  libraryPublished,
  libraryPublishedWithoutUser,
  libraryDraftWithoutChanges,
  libraryData,
} = mockContentLibrary;

const render = (libraryId: string = mockLibraryId) =>
  baseRender(<LibraryInfo />, {
    extraWrapper: ({ children }) => <LibraryProvider libraryId={libraryId}>{children}</LibraryProvider>,
  });

let axiosMock: MockAdapter;
let mockShowToast: (message: string) => void;
let validateUserPermissionsMock: jest.SpiedFunction<typeof validateUserPermissions>;

mockContentLibrary.applyMock();

describe('<LibraryInfo />', () => {
  beforeEach(() => {
    const mocks = initializeMocks();
    axiosMock = mocks.axiosMock;
    mockShowToast = mocks.mockShowToast;
    validateUserPermissionsMock = mocks.validateUserPermissionsMock;

    validateUserPermissionsMock.mockResolvedValue({ canPublish: true, canManageTeam: true });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should render Library info sidebar', async () => {
    render();

    expect(await screen.findByText(libraryData.org)).toBeInTheDocument();

    expect(screen.getByText('Draft')).toBeInTheDocument();
    expect(screen.getByText('(Never Published)')).toBeInTheDocument();
    expect(screen.getByText('July 22, 2024')).toBeInTheDocument();
    expect(screen.getByText('staff')).toBeInTheDocument();
    expect(screen.getByText('July 20, 2024')).toBeInTheDocument();
    expect(screen.getByText('June 26, 2024')).toBeInTheDocument();
  });

  it('should render Library info in draft state without user', async () => {
    render(libraryDraftWithoutUser);

    expect(await screen.findByText(libraryData.org)).toBeInTheDocument();

    expect(screen.getByText('Draft')).toBeInTheDocument();
    expect(screen.getByText('(Never Published)')).toBeInTheDocument();
    expect(screen.getByText('July 22, 2024')).toBeInTheDocument();
    expect(screen.queryByText('staff')).not.toBeInTheDocument();
  });

  it('should render Library creation date if last draft created date is null', async () => {
    render(libraryNoDraftDate);

    expect(await screen.findByText(libraryData.org)).toBeInTheDocument();

    expect(screen.getByText('Draft')).toBeInTheDocument();
    expect(screen.getByText('(Never Published)')).toBeInTheDocument();
    expect(screen.getAllByText('June 26, 2024')[0]).toBeInTheDocument();
    expect(screen.getAllByText('June 26, 2024')[1]).toBeInTheDocument();
  });

  it('should render library info in draft state without date', async () => {
    render(libraryNoDraftNoCrateDate);

    expect(await screen.findByText(libraryData.org)).toBeInTheDocument();

    expect(screen.getByText('Draft')).toBeInTheDocument();
    expect(screen.getByText('(Never Published)')).toBeInTheDocument();
  });

  it('should render library info with unpublished changes', async () => {
    render(libraryUnpublishedChanges);

    expect(await screen.findByText(libraryData.org)).toBeInTheDocument();

    expect(screen.getByText('Draft')).toBeInTheDocument();
    expect(screen.queryByText('(Never Published)')).not.toBeInTheDocument();
    expect(screen.getByText('July 22, 2024')).toBeInTheDocument();
    expect(screen.getByText('staff')).toBeInTheDocument();
  });

  it('should render published library info sidebar', async () => {
    render(libraryPublished);

    expect(await screen.findByText(libraryData.org)).toBeInTheDocument();

    // First 'Published' from the state
    expect(screen.getAllByText('Published')[0]).toBeInTheDocument();
    // Second 'Published' from the published button
    expect(screen.getAllByText('Published')[1]).toBeInTheDocument();
    expect(screen.getByText('July 26, 2024')).toBeInTheDocument();
    expect(screen.getByText('staff')).toBeInTheDocument();
  });

  it('should render published library info without user', async () => {
    render(libraryPublishedWithoutUser);

    expect(await screen.findByText(libraryData.org)).toBeInTheDocument();

    // First 'Published' from the state
    expect(screen.getAllByText('Published')[0]).toBeInTheDocument();
    // Second 'Published' from the published button
    expect(screen.getAllByText('Published')[1]).toBeInTheDocument();
    expect(screen.getByText('July 26, 2024')).toBeInTheDocument();
    expect(screen.queryByText('staff')).not.toBeInTheDocument();
  });

  it('should publish library', async () => {
    const url = getCommitLibraryChangesUrl(libraryData.id);
    axiosMock.onPost(url).reply(200);
    render();

    expect(await screen.findByText(libraryData.org)).toBeInTheDocument();

    const publishButton = screen.getByRole('button', { name: /publish/i });
    fireEvent.click(publishButton);

    await waitFor(() => {
      expect(axiosMock.history.post[0].url).toEqual(url);
      expect(mockShowToast).toHaveBeenCalledWith('Library published successfully');
    });
  });

  it('should publish library 2', async () => {
    const useCommitLibraryChangesSpy = jest
      .spyOn(apiHooks, 'useCommitLibraryChanges')
      .mockReturnValue(
        // @ts-ignore
        {
          mutate: jest.fn(),
          mutateAsync: jest.fn(),
          status: 'pending',
        },
      );

    render();

    expect(await screen.findByText(libraryData.org)).toBeInTheDocument();

    const publishButton = screen.getByRole('button', { name: /publish/i });
    fireEvent.click(publishButton);

    await waitFor(() => {
      expect(screen.getByText(/publishing/i)).toBeInTheDocument();
    });
    useCommitLibraryChangesSpy.mockRestore();
  });

  it('should show error on publish library', async () => {
    const url = getCommitLibraryChangesUrl(libraryData.id);
    axiosMock.onPost(url).reply(500);
    render();

    expect(await screen.findByText(libraryData.org)).toBeInTheDocument();

    const publishButton = screen.getByRole('button', { name: /publish/i });
    fireEvent.click(publishButton);

    await waitFor(() => {
      expect(axiosMock.history.post[0].url).toEqual(url);
      expect(mockShowToast).toHaveBeenCalledWith('There was an error publishing the library.');
    });
  });

  it('should discard changes', async () => {
    const url = getCommitLibraryChangesUrl(libraryData.id);
    axiosMock.onDelete(url).reply(200);
    render();

    expect(await screen.findByText(libraryData.org)).toBeInTheDocument();

    const discardButton = screen.getByRole('button', { name: /discard changes/i });
    fireEvent.click(discardButton);
    const confirmBtn = screen.getByRole('button', { name: /discard/i });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(axiosMock.history.delete[0].url).toEqual(url);
      expect(mockShowToast).toHaveBeenCalledWith('Library changes reverted successfully');
    });
  });

  it('should show error on discard changes', async () => {
    const url = getCommitLibraryChangesUrl(libraryData.id);
    axiosMock.onDelete(url).reply(500);
    render();

    expect(await screen.findByText(libraryData.org)).toBeInTheDocument();

    const discardButton = screen.getByRole('button', { name: /discard changes/i });
    fireEvent.click(discardButton);
    const confirmBtn = screen.getByRole('button', { name: /discard/i });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(axiosMock.history.delete[0].url).toEqual(url);
      expect(mockShowToast).toHaveBeenCalledWith('There was an error reverting changes in the library.');
    });
  });

  it('discard changes btn should be disabled for new libraries', async () => {
    render(libraryDraftWithoutChanges);

    expect(await screen.findByText(libraryData.org)).toBeInTheDocument();

    const discardButton = screen.getByRole('button', { name: /discard changes/i });
    expect(discardButton).toBeDisabled();
  });

  it('discard changes btn should be enabled for new libraries if components are added', async () => {
    render();

    expect(await screen.findByText(libraryData.org)).toBeInTheDocument();

    const discardButton = screen.getByRole('button', { name: /discard changes/i });
    expect(discardButton).not.toBeDisabled();
  });

  it('should render library info in read-only mode', async () => {
    render(libraryIdReadOnly);

    expect(await screen.findByText(libraryData.org)).toBeInTheDocument();

    expect(screen.queryByRole('button', { name: /publish/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /discard changes/i })).not.toBeInTheDocument();
  });

  it('publish and discard changes btns should be enabled for new libraries if components are added', async () => {
    render(libraryUnpublishedChanges);

    expect(await screen.findByText(libraryData.org)).toBeInTheDocument();

    const publishButton = screen.getByRole('button', { name: /publish/i });
    const discardButton = screen.getByRole('button', { name: /discard changes/i });

    expect(publishButton).not.toBeDisabled();
    expect(discardButton).not.toBeDisabled();
  });

  it('publish and discard changes btns should be absent for users who cannot edit the library', async () => {
    render(libraryIdReadOnly);

    expect(await screen.findByText(libraryData.org)).toBeInTheDocument();

    const publishButton = screen.queryByRole('button', { name: /publish/i });
    const discardButton = screen.queryByRole('button', { name: /discard changes/i });

    expect(publishButton).not.toBeInTheDocument();
    expect(discardButton).not.toBeInTheDocument();
  });

  it('display a redirection button when the site has an Admin Console', async () => {
    const adminConsoleUrl = 'http://localhost:2025/admin-console/authz';
    mergeSiteConfig({ externalRoutes: [{ role: adminConsoleRole, url: adminConsoleUrl }] });
    render();
    const manageTeam = await screen.findByText('Manage Access');
    expect(manageTeam).toBeInTheDocument();
    expect(manageTeam).toHaveAttribute(
      'href',
      `${adminConsoleUrl}?scope=${encodeURIComponent(libraryData.id)}`,
    );
    expect(manageTeam).toHaveAttribute('target', '_blank');
    expect(screen.getAllByText('Manage Access')).toHaveLength(1);
  });

  it('links the redirection button to the Admin Console\'s path, with the basename, when it is an app of the site', async () => {
    addTestApp({ routes: [{ path: '/admin-console/authz/*', handle: { roles: [adminConsoleRole] } }] });
    baseRender(<LibraryInfo />, {
      extraWrapper: ({ children }) => <LibraryProvider libraryId={mockLibraryId}>{children}</LibraryProvider>,
      routerProps: { basename: '/site', initialEntries: ['/site/'] },
    });
    const manageTeam = await screen.findByText('Manage Access');
    expect(manageTeam).toHaveAttribute(
      'href',
      `/site/admin-console/authz?scope=${encodeURIComponent(libraryData.id)}`,
    );
    expect(manageTeam).toHaveAttribute('target', '_blank');
  });

  it('does not take the Admin Console from ADMIN_CONSOLE_URL, which its role replaces', async () => {
    mergeAppConfig(appId, { ADMIN_CONSOLE_URL: 'http://localhost:2025/admin-console' });
    render();
    const manageTeam = await screen.findByRole('button', { name: 'Manage Access' });
    expect(manageTeam).not.toHaveAttribute('href');
  });

  it('renders settings section title', () => {
    render();
    expect(screen.getByText('Settings')).toBeInTheDocument();
  });

  it('renders PublicReadToggle when user can manage team', async () => {
    render();
    const allowSwitch = await screen.findByRole('switch', { name: /allow public read/i });
    expect(allowSwitch).toBeInTheDocument();
    await waitFor(() => {
      expect(allowSwitch).toBeEnabled();
    });
  });

  it('renders PublicReadToggle in disabled mode when user can not manage team', async () => {
    validateUserPermissionsMock.mockResolvedValue({ canPublish: true, canManageTeam: false });

    render();
    const allowSwitch = await screen.findByRole('switch', { name: /allow public read/i });
    expect(allowSwitch).toBeInTheDocument();
    await waitFor(() => {
      expect(allowSwitch).toBeDisabled();
    });
  });
});
