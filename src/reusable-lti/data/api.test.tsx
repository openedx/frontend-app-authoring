import { camelCaseObject } from '@edx/frontend-platform';
import {
  act,
  initializeMocks,
  makeQueryClientWrapper,
  renderHook,
  waitFor,
} from '@src/testUtils';
import {
  addStudioLoginRedirectInterceptor,
  cancelSignIn,
  resetStudioLoginRedirect,
  startSignIn,
} from '@src/generic/studio-login-redirect';
import {
  getReusableConfigurations,
  getReusableConfigurationsUrl,
} from './api';
import {
  catalogFailure,
  useReusableCatalog,
} from './apiHooks';
import { row, page, empty } from './api.mocks';
import { CatalogQuery } from './types';

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];
let queryClient: ReturnType<typeof initializeMocks>['queryClient'];
const expectedEmpty = camelCaseObject(empty);

beforeEach(() => {
  ({ axiosMock, queryClient } = initializeMocks());
});
afterEach(() => {
  queryClient.clear();
  axiosMock.restore();
});

it('maps catalog filters and ordering, forcing course context for an exact course run', async () => {
  axiosMock.onGet(getReusableConfigurationsUrl()).reply(200, page);
  const query: CatalogQuery = {
    search: 'tool',
    org: 'edX',
    contextType: 'organization',
    status: 'active',
    version: 'lti_1p3',
    courseKey: 'course-v1:org+course+run',
    ordering: 'recent',
  };
  await getReusableConfigurations(query);
  expect(axiosMock.history.get[0]).toMatchObject({
    url: getReusableConfigurationsUrl(),
    params: {
      search: 'tool',
      org: 'edX',
      context_type: 'course',
      status: 'active',
      version: 'lti_1p3',
      course_key: query.courseKey,
      ordering: '-created_at',
      page: 1,
    },
  });
});

it('maps pagination and preserves row permissions and nullable fields', async () => {
  axiosMock.onGet(getReusableConfigurationsUrl()).reply(200, {
    ...page,
    count: 25,
    next: null,
    previous: 'previous-page',
    num_pages: 2,
    current_page: 2,
    start: 20,
    results: [
      { ...row, description: 'Described tool' },
      { ...row, config_id: 'other', can_manage: true },
      { ...row, config_id: 'unassigned', version: null, context: null },
      { ...row, config_id: 'unnamed', name: null },
      { ...row, config_id: 'inactive', is_active: false },
    ],
  });
  const result = await getReusableConfigurations({ page: 2 });
  expect(axiosMock.history.get[0].params).toMatchObject({ page: 2 });
  expect(result).toMatchObject({
    count: 25,
    next: null,
    previous: 'previous-page',
    numPages: 2,
    currentPage: 2,
    start: 20,
    results: [
      {
        configId: row.config_id,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        canManage: false,
        description: 'Described tool',
        isActive: true,
        deepLinkingEnabled: false,
        agsMode: 'declarative',
        nrpsEnabled: false,
        context: { type: 'site' },
      },
      { canManage: true },
      { version: null, context: null, canManage: false },
      { name: null },
      { isActive: false },
    ],
  });
  expect(result.results).toHaveLength(5);
  expect(result.results[1].description).toBe('');
});

it('forwards unknown versions and accepts an empty catalog', async () => {
  // An empty but valid page stays available, and an unknown version filter is forwarded verbatim.
  axiosMock.onGet(getReusableConfigurationsUrl()).replyOnce(200, empty);
  expect(await getReusableConfigurations({ version: 'unknown' })).toEqual(expectedEmpty);
  expect(axiosMock.history.get).toHaveLength(1);
  expect(axiosMock.history.get[0].params).toMatchObject({ version: 'unknown', page: 1 });
  expect(axiosMock.history.get[0].params.status).toBeUndefined();
});

it.each([
  ['a non-object page', null],
  ['a non-numeric count', { ...page, count: '1' }],
  ['missing results', { ...page, results: undefined }],
  ['wrong results', { ...page, results: {} }],
])('rejects malformed catalog envelopes: %s', async (_label, body) => {
  axiosMock.onGet(getReusableConfigurationsUrl()).replyOnce(200, body);
  await expect(getReusableConfigurations()).rejects.toThrow(
    'Unexpected reusable configuration catalog response',
  );
});

it.each([
  {
    label: 'a detail body on page 2',
    pageNumber: 2,
    body: { detail: 'Página no válida.' },
    state: 'invalidPage',
  },
  {
    label: 'a detail body on page 1',
    pageNumber: 1,
    body: { detail: 'Invalid page.' },
    state: 'unsupported',
  },
  {
    label: 'a non-detail body on page 2',
    pageNumber: 2,
    body: { error: 'Resource not found' },
    state: 'unsupported',
  },
  {
    label: 'an HTML body on page 2',
    pageNumber: 2,
    body: '<html>Not found</html>',
    state: 'unsupported',
  },
])('classifies a 404 with $label as $state', async ({ pageNumber, body, state }) => {
  axiosMock.onGet(getReusableConfigurationsUrl()).replyOnce(404, body);
  const query = { page: pageNumber };
  const error = await getReusableConfigurations(query).catch((caught: unknown) => caught);

  expect(catalogFailure(error, query)).toBe(state);
});

it.each([
  { status: 401, state: 'unauthorized' },
  { status: 403, state: 'unauthorized' },
  { status: 404, state: 'unsupported' },
])('classifies HTTP $status as $state and recovers on remount', async ({ status, state }) => {
  axiosMock.onGet(getReusableConfigurationsUrl()).replyOnce(status);
  axiosMock.onGet(getReusableConfigurationsUrl()).reply(200, empty);

  const wrapper = makeQueryClientWrapper(queryClient);
  const catalog = renderHook(() => useReusableCatalog(), { wrapper });

  await waitFor(() => expect(catalog.result.current.isError).toBe(true));
  expect(catalogFailure(catalog.result.current.error)).toBe(state);

  catalog.rerender();
  expect(axiosMock.history.get).toHaveLength(1);
  catalog.unmount();

  const remount = renderHook(() => useReusableCatalog(), { wrapper });
  await waitFor(() => expect(remount.result.current.data).toEqual(expectedEmpty));
  expect(axiosMock.history.get).toHaveLength(2);
});

it.each([
  'network',
  'timeout',
  'HTML',
  'server error',
])('classifies %s as unavailable and recovers on refetch', async failure => {
  const handler = axiosMock.onGet(getReusableConfigurationsUrl());
  if (failure === 'network') {
    handler.networkErrorOnce();
  } else if (failure === 'timeout') {
    handler.timeoutOnce();
  } else if (failure === 'server error') {
    handler.replyOnce(500);
  } else {
    handler.replyOnce(200, '<html>Sign in</html>');
  }
  axiosMock.onGet(getReusableConfigurationsUrl()).reply(200, empty);
  const { result } = renderHook(() => useReusableCatalog(), {
    wrapper: makeQueryClientWrapper(queryClient),
  });
  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(catalogFailure(result.current.error)).toBe('unavailable');
  await act(async () => {
    await result.current.refetch();
  });
  await waitFor(() => expect(result.current.data).toEqual(expectedEmpty));
  expect(axiosMock.history.get).toHaveLength(2);
});

it.each(['retry', 'remount'])(
  'classifies a cancelled Studio sign-in as unavailable and recovers on %s',
  async recovery => {
    const removeInterceptor = addStudioLoginRedirectInterceptor();
    try {
      startSignIn();
      axiosMock.onGet(getReusableConfigurationsUrl()).reply(200, empty);
      const wrapper = makeQueryClientWrapper(queryClient);
      const first = renderHook(() => useReusableCatalog(), { wrapper });
      await act(async () => {
        await Promise.resolve();
      });
      act(() => cancelSignIn());
      await waitFor(() => expect(first.result.current.isError).toBe(true));
      expect(catalogFailure(first.result.current.error)).toBe('unavailable');
      expect(axiosMock.history.get).toHaveLength(0);
      if (recovery === 'retry') {
        await act(async () => {
          await first.result.current.refetch();
        });
        await waitFor(() => expect(first.result.current.data).toEqual(expectedEmpty));
      } else {
        first.unmount();
        const second = renderHook(() => useReusableCatalog(), { wrapper });
        await waitFor(() => expect(second.result.current.data).toEqual(expectedEmpty));
      }
      expect(axiosMock.history.get).toHaveLength(1);
    } finally {
      removeInterceptor();
      resetStudioLoginRedirect();
    }
  },
);

it('shares the default list request, reuses the remounted cache, and keys filter changes', async () => {
  axiosMock.onGet(getReusableConfigurationsUrl()).replyOnce(200, page);
  axiosMock.onGet(getReusableConfigurationsUrl()).reply(200, empty);
  const expected = camelCaseObject(page);
  const wrapper = makeQueryClientWrapper(queryClient);
  const shared = renderHook(() => useReusableCatalog(), { wrapper });
  const list = renderHook(() => useReusableCatalog({ page: 1, ordering: 'name' }), { wrapper });
  await waitFor(() => expect(list.result.current.data).toEqual(expected));
  expect(shared.result.current.data).toEqual(list.result.current.data);
  expect(axiosMock.history.get[0].params.ordering).toBeUndefined();
  shared.unmount();
  list.unmount();
  const remount = renderHook(() => useReusableCatalog(), { wrapper });
  await waitFor(() => expect(remount.result.current.data).toEqual(expected));
  expect(axiosMock.history.get).toHaveLength(1);
  const filtered = renderHook(() => useReusableCatalog({ ordering: 'updated', search: 'other' }), { wrapper });
  await waitFor(() => expect(filtered.result.current.data).toEqual(expectedEmpty));
  expect(remount.result.current.data).toEqual(expected);
  expect(axiosMock.history.get).toHaveLength(2);
  expect(axiosMock.history.get[1].params).toMatchObject({ ordering: '-updated_at', search: 'other' });
});
