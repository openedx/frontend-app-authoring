import userEvent from '@testing-library/user-event';
import {
  act,
  initializeMocks,
  render,
  screen,
  waitFor,
} from '@src/testUtils';
import PublicReadToggle from './PublicReadToggle';
import messages from './messages';

jest.mock('../data/apiHooks', () => ({
  useContentLibrary: jest.fn(),
  useUpdateLibraryMetadata: jest.fn(),
}));

const mockUseContentLibrary = require('../data/apiHooks').useContentLibrary;
const mockUseUpdateLibraryMetadata = require('../data/apiHooks').useUpdateLibraryMetadata;

let mockShowToast;

describe('PublicReadToggle', () => {
  beforeEach(() => {
    const mocks = initializeMocks();
    mockShowToast = mocks.mockShowToast;
  });

  it('renders toggle when allowPublicRead is true and canEditToggle is true', () => {
    mockUseContentLibrary.mockReturnValue({ data: { allowPublicRead: true } });
    mockUseUpdateLibraryMetadata.mockReturnValue({ mutateAsync: jest.fn(), isPending: false });

    render(
      <PublicReadToggle libraryId="lib1" canEditToggle />,
    );
    expect(screen.getByText(messages.publicReadToggleLabel.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages.publicReadToggleSubtext.defaultMessage)).toBeInTheDocument();
  });

  it('toggle is disabled when canEditToggle is false', () => {
    mockUseContentLibrary.mockReturnValue({ data: { allowPublicRead: true } });
    mockUseUpdateLibraryMetadata.mockReturnValue({ mutateAsync: jest.fn(), isPending: false });

    render(
      <PublicReadToggle libraryId="lib1" canEditToggle={false} />,
    );
    expect(screen.getByRole('switch')).toBeDisabled();
  });

  it('calls updateLibrary and shows success toast when toggle is changed', async () => {
    const user = userEvent.setup();
    const mockMutateAsync = jest.fn().mockImplementation(() => Promise.resolve());
    mockUseContentLibrary.mockReturnValue({ data: { allowPublicRead: false } });
    mockUseUpdateLibraryMetadata.mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false });

    render(
      <PublicReadToggle libraryId="lib1" canEditToggle />,
    );
    await user.click(screen.getByRole('switch'));
    expect(mockMutateAsync).toHaveBeenCalledWith(
      {
        id: 'lib1',
        allow_public_read: true,
      },
    );
    expect(mockShowToast).toHaveBeenCalledTimes(1);
    expect(mockShowToast).toHaveBeenCalledWith(messages.publicReadToggleSuccess.defaultMessage);
  });

  it('shows error toast with Retry action when updateLibrary fails', async () => {
    const user = userEvent.setup();
    const mockMutateAsync = jest.fn();

    const error = {
      customAttributes: {
        httpErrorStatus: 500,
      },
    };

    mockMutateAsync.mockImplementation((_, options) => {
      if (options?.onError) {
        options.onError(error);
      }
      return Promise.reject(error);
    });

    mockUseContentLibrary.mockReturnValue({ data: { allowPublicRead: false } });
    mockUseUpdateLibraryMetadata.mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false });

    render(
      <PublicReadToggle libraryId="lib1" canEditToggle />,
    );

    await user.click(screen.getByRole('switch'));

    expect(mockMutateAsync).toHaveBeenCalledWith(
      {
        id: 'lib1',
        allow_public_read: true,
      },
    );

    expect(mockShowToast).toHaveBeenCalledWith(
      messages.publicReadToggleDefaultError.defaultMessage,
      expect.objectContaining({
        label: messages.publicReadToggleRetry.defaultMessage,
        onClick: expect.any(Function),
      }),
    );
  });

  it('shows error toast with Retry action when updateLibrary promise is rejected', async () => {
    const user = userEvent.setup();
    const mockMutateAsync = jest.fn().mockRejectedValue(new Error('Network error'));

    mockUseContentLibrary.mockReturnValue({ data: { allowPublicRead: false } });
    mockUseUpdateLibraryMetadata.mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false });

    render(
      <PublicReadToggle libraryId="lib1" canEditToggle />,
    );

    await user.click(screen.getByRole('switch'));
    expect(mockMutateAsync).toHaveBeenCalledWith(
      {
        id: 'lib1',
        allow_public_read: true,
      },
    );
    expect(mockShowToast).toHaveBeenCalledWith(
      messages.publicReadToggleDefaultError.defaultMessage,
      expect.objectContaining({
        label: messages.publicReadToggleRetry.defaultMessage,
        onClick: expect.any(Function),
      }),
    );
  });

  it('retries with the captured payload and shows success toast on Retry click', async () => {
    const user = userEvent.setup();
    const mockMutateAsync = jest.fn()
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce(undefined);

    mockUseContentLibrary.mockReturnValue({ data: { allowPublicRead: false } });
    mockUseUpdateLibraryMetadata.mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false });

    const { rerender } = render(
      <PublicReadToggle libraryId="lib1" canEditToggle />,
    );

    await user.click(screen.getByRole('switch'));
    expect(mockMutateAsync).toHaveBeenNthCalledWith(1, { id: 'lib1', allow_public_read: true });
    expect(mockShowToast).toHaveBeenCalledWith(
      messages.publicReadToggleDefaultError.defaultMessage,
      expect.objectContaining({
        label: messages.publicReadToggleRetry.defaultMessage,
        onClick: expect.any(Function),
      }),
    );

    // Simulate library state changing before Retry is clicked to verify payload is not re-derived.
    mockUseContentLibrary.mockReturnValue({ data: { allowPublicRead: true } });
    rerender(<PublicReadToggle libraryId="lib1" canEditToggle />);

    const retryAction = mockShowToast.mock.calls[0][1];
    act(() => {
      retryAction.onClick();
    });

    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledTimes(2);
    });
    expect(mockMutateAsync).toHaveBeenNthCalledWith(2, { id: 'lib1', allow_public_read: true });
    expect(mockShowToast).toHaveBeenNthCalledWith(2, messages.publicReadToggleSuccess.defaultMessage);
  });

  it('shows error toast with Retry action again when retry fails', async () => {
    const user = userEvent.setup();
    const mockMutateAsync = jest.fn()
      .mockRejectedValueOnce(new Error('First failure'))
      .mockRejectedValueOnce(new Error('Retry failure'));

    mockUseContentLibrary.mockReturnValue({ data: { allowPublicRead: false } });
    mockUseUpdateLibraryMetadata.mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false });

    render(
      <PublicReadToggle libraryId="lib1" canEditToggle />,
    );

    await user.click(screen.getByRole('switch'));
    const retryAction = mockShowToast.mock.calls[0][1];
    act(() => {
      retryAction.onClick();
    });

    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledTimes(2);
    });
    expect(mockMutateAsync).toHaveBeenNthCalledWith(2, { id: 'lib1', allow_public_read: true });
    expect(mockShowToast).toHaveBeenNthCalledWith(
      2,
      messages.publicReadToggleDefaultError.defaultMessage,
      expect.objectContaining({
        label: messages.publicReadToggleRetry.defaultMessage,
        onClick: expect.any(Function),
      }),
    );
  });

  it('sends false when toggling off and retries with false on failure', async () => {
    const user = userEvent.setup();
    const mockMutateAsync = jest.fn()
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce(undefined);

    mockUseContentLibrary.mockReturnValue({ data: { allowPublicRead: true } });
    mockUseUpdateLibraryMetadata.mockReturnValue({ mutateAsync: mockMutateAsync, isPending: false });

    render(
      <PublicReadToggle libraryId="lib1" canEditToggle />,
    );

    await user.click(screen.getByRole('switch'));
    expect(mockMutateAsync).toHaveBeenNthCalledWith(1, { id: 'lib1', allow_public_read: false });
    const retryAction = mockShowToast.mock.calls[0][1];
    act(() => {
      retryAction.onClick();
    });

    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledTimes(2);
    });
    expect(mockMutateAsync).toHaveBeenNthCalledWith(2, { id: 'lib1', allow_public_read: false });
    expect(mockShowToast).toHaveBeenNthCalledWith(2, messages.publicReadToggleSuccess.defaultMessage);
  });
});
