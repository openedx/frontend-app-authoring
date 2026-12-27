import {
  initializeMocks,
  render,
  screen,
  waitFor,
} from '@src/testUtils';
import { mockContentSearchConfig, mockFetchIndexDocuments } from '@src/search-manager/data/api.mock';

import {
  mockContentLibrary,
  mockLibraryBlockMetadata,
  mockGetEntityLinks,
  mockGetComponentHierarchy,
} from '../data/api.mocks';
import { LibraryProvider } from '../common/context/LibraryContext';
import { SidebarBodyItemId, SidebarProvider } from '../common/context/SidebarContext';
import ComponentInfo from './ComponentInfo';
import { getXBlockPublishApiUrl } from '../data/api';

mockContentSearchConfig.applyMock();
mockContentLibrary.applyMock();
mockLibraryBlockMetadata.applyMock();
mockGetEntityLinks.applyMock();
mockFetchIndexDocuments.applyMock();
mockGetComponentHierarchy.applyMock();
jest.mock('./ComponentPreview', () => ({
  __esModule: true, // Required when mocking 'default' export
  default: () => <div>Mocked preview</div>,
}));
jest.mock('./ComponentManagement', () => ({
  __esModule: true, // Required when mocking 'default' export
  default: () => <div>Mocked management tab</div>,
}));

const withLibraryId = (libraryId: string, sidebarComponentUsageKey: string) => ({
  extraWrapper: ({ children }: { children: React.ReactNode; }) => (
    <LibraryProvider libraryId={libraryId}>
      <SidebarProvider
        initialSidebarItemInfo={{
          id: sidebarComponentUsageKey,
          type: SidebarBodyItemId.ComponentInfo,
        }}
      >
        {children}
      </SidebarProvider>
    </LibraryProvider>
  ),
});

describe('<ComponentInfo> Sidebar', () => {
  let mocks: ReturnType<typeof initializeMocks>;

  beforeEach(() => {
    mocks = initializeMocks();
    mocks.validateUserPermissionsMock.mockResolvedValue({ canPublish: true });
  });

  it('should show a disabled "Edit" button when the component type is not editable', async () => {
    render(
      <ComponentInfo />,
      withLibraryId(mockContentLibrary.libraryId, mockLibraryBlockMetadata.usageKeyUnsupportedXBlock),
    );

    const editButton = await screen.findByRole('button', { name: /Edit component/ });
    expect(editButton).toBeDisabled();
  });

  it('hides edit and publish actions when the library is read-only', async () => {
    render(
      <ComponentInfo />,
      withLibraryId(mockContentLibrary.libraryIdReadOnly, mockLibraryBlockMetadata.usageKeyNeverPublished),
    );

    expect(await screen.findByText('Mocked preview')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Edit component/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Publish Changes/i })).not.toBeInTheDocument();
  });

  it('should show a working "Edit" button for a normal component', async () => {
    render(
      <ComponentInfo />,
      withLibraryId(mockContentLibrary.libraryId, mockLibraryBlockMetadata.usageKeyPublished),
    );

    const editButton = await screen.findByRole('button', { name: /Edit component/ });
    await waitFor(() => expect(editButton).not.toBeDisabled());
  });

  it('should show a "Published" chip when the component is already published', async () => {
    render(
      <ComponentInfo />,
      withLibraryId(mockContentLibrary.libraryId, mockLibraryBlockMetadata.usageKeyPublishDisabled),
    );
    expect(await screen.findByText(/Published/)).toBeInTheDocument();
  });

  it('hides Publish Changes for contributors who can edit a draft component', async () => {
    mocks.validateUserPermissionsMock.mockResolvedValue({ canPublish: false });
    render(
      <ComponentInfo />,
      withLibraryId(mockContentLibrary.libraryId, mockLibraryBlockMetadata.usageKeyNeverPublished),
    );

    expect(await screen.findByRole('button', { name: /Edit component/ })).toBeEnabled();
    expect(screen.queryByRole('button', { name: /Publish Changes/i })).not.toBeInTheDocument();
  });

  it('should show a working "Publish Changes" button when the component is not published', async () => {
    render(
      <ComponentInfo />,
      withLibraryId(mockContentLibrary.libraryId, mockLibraryBlockMetadata.usageKeyNeverPublished),
    );
    const publishButton = await screen.findByRole('button', { name: /Publish Changes/ });
    await waitFor(() => expect(publishButton).not.toBeDisabled());
  });

  it('should show the confirmation box', async () => {
    render(
      <ComponentInfo />,
      withLibraryId(mockContentLibrary.libraryId, mockLibraryBlockMetadata.usageKeyNeverPublished),
    );
    const publishButton = await screen.findByRole('button', { name: /Publish Changes/ });
    const editButton = screen.getByRole('button', { name: /edit component/i });
    const menuButton = screen.getByRole('button', { name: /component actions menu/i });
    expect(publishButton).toBeInTheDocument();
    expect(editButton).toBeInTheDocument();
    expect(menuButton).toBeInTheDocument();
    publishButton.click();

    // Should show hirearchy info
    expect(await screen.findByText(/Confirm Publish/i)).toBeInTheDocument();

    // Should hide all action buttons
    expect(publishButton).not.toBeInTheDocument();
    expect(editButton).not.toBeInTheDocument();
    expect(menuButton).not.toBeInTheDocument();

    // Click on Cancel
    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    cancelButton.click();

    // Should show all action buttons
    expect(publishButton).not.toBeInTheDocument();
    expect(editButton).not.toBeInTheDocument();
    expect(menuButton).not.toBeInTheDocument();
  });

  it('should show publish confirmation on first publish', async () => {
    render(
      <ComponentInfo />,
      withLibraryId(mockContentLibrary.libraryId, mockLibraryBlockMetadata.usageKeyNeverPublished),
    );

    const publishButton = await screen.findByRole('button', { name: /Publish Changes/i });
    publishButton.click();

    // Should show the confirmation box
    expect(await screen.findByText(/Confirm Publish/i)).toBeInTheDocument();
    const secondPublishButton = screen.getByRole('button', { name: /publish/i });
    secondPublishButton.click();
  });

  it('should show publish confirmation on already published', async () => {
    render(
      <ComponentInfo />,
      withLibraryId(mockContentLibrary.libraryId, mockLibraryBlockMetadata.usageKeyPublishedWithChanges),
    );

    const publishButton = await screen.findByRole('button', { name: /Publish Changes/i });
    await waitFor(() => expect(publishButton).not.toBeDisabled());
    publishButton.click();

    // Should show the confirmation box
    expect(await screen.findByText(/Confirm Publish/i)).toBeInTheDocument();
    const secondPublishButton = screen.getByRole('button', { name: /publish/i });
    secondPublishButton.click();
  });

  it('should show publish confirmation on already published empty downstreams', async () => {
    render(
      <ComponentInfo />,
      withLibraryId(mockContentLibrary.libraryId, mockLibraryBlockMetadata.usageKeyPublishedWithChangesV2),
    );

    const publishButton = await screen.findByRole('button', { name: /Publish Changes/i });
    await waitFor(() => expect(publishButton).not.toBeDisabled());
    publishButton.click();

    // Should show the confirmation box
    expect(await screen.findByText(/Confirm Publish/i)).toBeInTheDocument();
    const secondPublishButton = screen.getByRole('button', { name: /publish/i });
    secondPublishButton.click();
  });

  it('should show toast message when the component is published successfully', async () => {
    const { axiosMock, mockShowToast } = mocks;
    const url = getXBlockPublishApiUrl(mockLibraryBlockMetadata.usageKeyNeverPublished);
    axiosMock.onPost(url).reply(200);
    render(
      <ComponentInfo />,
      withLibraryId(mockContentLibrary.libraryId, mockLibraryBlockMetadata.usageKeyNeverPublished),
    );

    const publishButton = await screen.findByRole('button', { name: /Publish Changes/i });
    publishButton.click();

    // Should show the confirmation box
    expect(await screen.findByText(/Confirm Publish/i)).toBeInTheDocument();
    const secondPublishButton = screen.getByRole('button', { name: /publish/i });
    secondPublishButton.click();

    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith('Component published successfully.');
    });
  });

  it('should show toast message when the component fails to be published', async () => {
    const { axiosMock, mockShowToast } = mocks;
    const url = getXBlockPublishApiUrl(mockLibraryBlockMetadata.usageKeyNeverPublished);
    axiosMock.onPost(url).reply(500);
    render(
      <ComponentInfo />,
      withLibraryId(mockContentLibrary.libraryId, mockLibraryBlockMetadata.usageKeyNeverPublished),
    );

    const publishButton = await screen.findByRole('button', { name: /Publish Changes/i });
    publishButton.click();

    // Should show the confirmation box
    expect(await screen.findByText(/Confirm Publish/i)).toBeInTheDocument();
    const secondPublishButton = screen.getByRole('button', { name: /publish/i });
    secondPublishButton.click();

    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith('There was an error publishing the component.');
    });
  });
});
