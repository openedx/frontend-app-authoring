import { ReactNode } from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import MockAdapter from 'axios-mock-adapter';
import { initializeMocks } from '@src/testUtils';
import { getAuthzApiUrl } from './api';
import { useUserPermissions } from './apiHooks';

let axiosMock: MockAdapter;
let queryClient: QueryClient;

const validateUrl = () => getAuthzApiUrl('v1/permissions/validate/me');

const wrapper = ({ children }: { children: ReactNode; }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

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

/** The one request the hook made: to Studio's authz API, with the query's items. */
const expectOneRequest = (query: Record<string, unknown>) => {
  expect(axiosMock.history.post).toHaveLength(1);
  expect(axiosMock.history.post[0].url).toBe(validateUrl());
  expect(JSON.parse(axiosMock.history.post[0].data)).toEqual(Object.values(query));
};

describe('useUserPermissions', () => {
  beforeEach(() => {
    const mocks = initializeMocks();
    axiosMock = mocks.axiosMock;
    queryClient = mocks.queryClient;
    // These tests are about the request itself, which `initializeMocks()` stubs out for every other test.
    mocks.validateUserPermissionsMock.mockRestore();
  });

  it('returns allowed true when permission is valid', async () => {
    axiosMock.onPost(validateUrl()).reply(200, mockValidSinglePermission);

    const { result } = renderHook(() => useUserPermissions(singlePermission), { wrapper });

    await waitFor(() => expect(result.current).toBeDefined());
    await waitFor(() => expect(result.current.data).toBeDefined());

    expectOneRequest(singlePermission);
    expect(result.current.data!.canRead).toBe(true);
  });

  it('returns allowed false when permission is invalid', async () => {
    axiosMock.onPost(validateUrl()).reply(200, mockInvalidSinglePermission);

    const { result } = renderHook(() => useUserPermissions(singlePermission), { wrapper });
    await waitFor(() => expect(result.current).toBeDefined());
    await waitFor(() => expect(result.current.data).toBeDefined());

    expectOneRequest(singlePermission);
    expect(result.current.data!.canRead).toBe(false);
  });

  it('returns allowed true when multiple permissions are valid', async () => {
    axiosMock.onPost(validateUrl()).reply(200, mockValidMultiplePermissions);

    const { result } = renderHook(() => useUserPermissions(multiplePermissions), { wrapper });

    await waitFor(() => expect(result.current).toBeDefined());
    await waitFor(() => expect(result.current.data).toBeDefined());

    expectOneRequest(multiplePermissions);
    expect(result.current.data!.canRead).toBe(true);
    expect(result.current.data!.canWrite).toBe(true);
  });

  it('returns allowed false when multiple permissions are invalid', async () => {
    axiosMock.onPost(validateUrl()).reply(200, mockInvalidMultiplePermissions);

    const { result } = renderHook(() => useUserPermissions(multiplePermissions), { wrapper });
    await waitFor(() => expect(result.current).toBeDefined());
    await waitFor(() => expect(result.current.data).toBeDefined());

    expectOneRequest(multiplePermissions);
    expect(result.current.data!.canRead).toBe(false);
    expect(result.current.data!.canWrite).toBe(false);
  });

  it('returns allowed false when the permission is not included in the server response', async () => {
    axiosMock.onPost(validateUrl()).reply(200, mockEmptyPermissions);

    const { result } = renderHook(() => useUserPermissions(singlePermission), { wrapper });
    await waitFor(() => expect(result.current).toBeDefined());
    await waitFor(() => expect(result.current.data).toBeDefined());

    expectOneRequest(singlePermission);
    expect(result.current.data!.canRead).toBe(false);
  });

  it('answers every key that asks for the same action and scope', async () => {
    const sameCheckTwice = {
      canRead: singlePermission.canRead,
      canAlsoRead: { ...singlePermission.canRead },
    };
    axiosMock.onPost(validateUrl()).reply(200, mockValidSinglePermission);

    const { result } = renderHook(() => useUserPermissions(sameCheckTwice), { wrapper });
    await waitFor(() => expect(result.current.data).toBeDefined());

    expect(result.current.data).toEqual({ canRead: true, canAlsoRead: true });
  });

  it('handles error when the API call fails', async () => {
    axiosMock.onPost(validateUrl()).reply(500);

    const { result } = renderHook(() => useUserPermissions(singlePermission), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expectOneRequest(singlePermission);
    expect(result.current.data).toBeUndefined();
  });

  it('makes no request when it is not enabled', async () => {
    const { result } = renderHook(() => useUserPermissions(singlePermission, false), { wrapper });

    expect(result.current.data).toBeUndefined();
    expect(result.current.isLoading).toBe(false);
    expect(axiosMock.history.post).toHaveLength(0);
  });
});
