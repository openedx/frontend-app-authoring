import { act, ReactNode } from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { getAuthenticatedHttpClient } from '@openedx/frontend-base';
import { useUserPermissions } from './apiHooks';

jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  getAuthenticatedHttpClient: jest.fn(),
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  const wrapper = ({ children }: { children: ReactNode; }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  return wrapper;
};

const singlePermission = {
  canRead: {
    action: 'example.read',
    scope: 'lib:example-org:test-lib',
  },
};

const mockValidSinglePermission = [
  { action: 'example.read', scope: 'lib:example-org:test-lib', allowed: true },
];

const mockInvalidSinglePermission = [
  { action: 'example.read', scope: 'lib:example-org:test-lib', allowed: false },
];

const mockEmptyPermissions = [
  // No permissions returned
];

const multiplePermissions = {
  canRead: {
    action: 'example.read',
    scope: 'lib:example-org:test-lib',
  },
  canWrite: {
    action: 'example.write',
    scope: 'lib:example-org:test-lib',
  },
};

const mockValidMultiplePermissions = [
  { action: 'example.read', scope: 'lib:example-org:test-lib', allowed: true },
  { action: 'example.write', scope: 'lib:example-org:test-lib', allowed: true },
];

const mockInvalidMultiplePermissions = [
  { action: 'example.read', scope: 'lib:example-org:test-lib', allowed: false },
  { action: 'example.write', scope: 'lib:example-org:test-lib', allowed: false },
];

describe('useUserPermissions', () => {
  beforeEach(() => {
    // TODO: convert this test to use `initializeMocks()` / `testUtils.tsx`
    jest.clearAllMocks();
  });

  it('returns allowed true when permission is valid', async () => {
    // @ts-ignore since `getAuthenticatedHttpClient` is mocked.
    getAuthenticatedHttpClient.mockReturnValue({
      post: jest.fn().mockResolvedValueOnce({ data: mockValidSinglePermission }),
    });

    const { result } = renderHook(() => useUserPermissions(singlePermission), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current).toBeDefined());
    await waitFor(() => expect(result.current.data).toBeDefined());

    expect(getAuthenticatedHttpClient).toHaveBeenCalled();
    expect(result.current.data!.canRead).toBe(true);
  });

  it('returns allowed false when permission is invalid', async () => {
    // @ts-ignore since `getAuthenticatedHttpClient` is mocked.
    getAuthenticatedHttpClient.mockReturnValue({
      post: jest.fn().mockResolvedValue({ data: mockInvalidSinglePermission }),
    });

    const { result } = renderHook(() => useUserPermissions(singlePermission), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(result.current).toBeDefined());
    await waitFor(() => expect(result.current.data).toBeDefined());

    expect(getAuthenticatedHttpClient).toHaveBeenCalled();
    expect(result.current.data!.canRead).toBe(false);
  });

  it('returns allowed true when multiple permissions are valid', async () => {
    // @ts-ignore since `getAuthenticatedHttpClient` is mocked.
    getAuthenticatedHttpClient.mockReturnValue({
      post: jest.fn().mockResolvedValueOnce({ data: mockValidMultiplePermissions }),
    });

    const { result } = renderHook(() => useUserPermissions(multiplePermissions), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current).toBeDefined());
    await waitFor(() => expect(result.current.data).toBeDefined());

    expect(getAuthenticatedHttpClient).toHaveBeenCalled();
    expect(result.current.data!.canRead).toBe(true);
    expect(result.current.data!.canWrite).toBe(true);
  });

  it('returns allowed false when multiple permissions are invalid', async () => {
    // @ts-ignore since `getAuthenticatedHttpClient` is mocked.
    getAuthenticatedHttpClient.mockReturnValue({
      post: jest.fn().mockResolvedValue({ data: mockInvalidMultiplePermissions }),
    });

    const { result } = renderHook(() => useUserPermissions(multiplePermissions), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(result.current).toBeDefined());
    await waitFor(() => expect(result.current.data).toBeDefined());

    expect(getAuthenticatedHttpClient).toHaveBeenCalled();
    expect(result.current.data!.canRead).toBe(false);
    expect(result.current.data!.canWrite).toBe(false);
  });

  it('returns allowed false when the permission is not included in the server response', async () => {
    // @ts-ignore since `getAuthenticatedHttpClient` is mocked.
    getAuthenticatedHttpClient.mockReturnValue({
      post: jest.fn().mockResolvedValue({ data: mockEmptyPermissions }),
    });

    const { result } = renderHook(() => useUserPermissions(singlePermission), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(result.current).toBeDefined());
    await waitFor(() => expect(result.current.data).toBeDefined());

    expect(getAuthenticatedHttpClient).toHaveBeenCalled();
    expect(result.current.data!.canRead).toBe(false);
  });

  it('handles error when the API call fails', async () => {
    const mockError = new Error('API Error');

    // @ts-ignore since `getAuthenticatedHttpClient` is mocked.
    getAuthenticatedHttpClient.mockReturnValue({
      post: jest.fn().mockRejectedValue(new Error('API Error')),
    });

    try {
      act(() => {
        renderHook(() => useUserPermissions(singlePermission), {
          wrapper: createWrapper(),
        });
      });
    } catch (error) {
      expect(error).toEqual(mockError); // Check for the expected error
    }
  });
});
