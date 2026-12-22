/* istanbul ignore file */
/* eslint-disable react/prop-types */
/* eslint-disable import/no-extraneous-dependencies */
/**
 * Helper functions for writing tests.
 *
 * Config between tests: `src/setupTest.js` puts the test site config back before every test (before the test's own
 * `beforeEach` hooks), which undoes `mergeSiteConfig()`, `mergeAppConfig()`, `setSiteConfig()`, `addTestApp()` and
 * `addSlotOperations()` alike. So a test:
 *
 * - sets the config it needs with `mergeSiteConfig({...})` or `mergeAppConfig(appId, {...})`, in its body or in a
 *   `beforeEach`, before or after `initializeMocks()` (which leaves config as it finds it);
 * - does not reset it afterwards, and never "resets" a key to `null` (that gives the production default from
 *   `defaultConfig`, not the test site's value);
 * - does not set config in a `beforeAll` or at module level: it is gone before the first test runs;
 * - does not mock `getSiteConfig` or `getAppConfig`.
 */
import React, { useMemo, useState } from 'react';
import { AxiosError, AxiosHeaders } from 'axios';
import { jest } from '@jest/globals';
import {
  type App,
  AUTHENTICATED_USER_CHANGED,
  CONFIG_CHANGED,
  CurrentAppProvider,
  ErrorBoundary,
  getAuthenticatedHttpClient,
  getAuthenticatedUser,
  getSiteConfig,
  initializeMockApp,
  IntlProvider,
  mergeAppConfig,
  type RoleRouteObject,
  setSiteConfig,
  SiteContext,
  type SlotOperation,
  type User,
  useSiteEvent,
} from '@openedx/frontend-base';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, type RenderResult } from '@testing-library/react';
import MockAdapter from 'axios-mock-adapter';
import {
  createMemoryRouter,
  generatePath,
  MemoryRouter,
  MemoryRouterProps,
  Route,
  RouterProvider,
  Routes,
} from 'react-router-dom';

import * as authzApi from '@src/authz/data/api';
import { appId } from './constants';
import { ToastContext, type ToastContextData } from './generic/toast-context';
import { getApiWaffleFlagsUrl } from './data/api';

let queryClient: QueryClient;
let axiosMock: MockAdapter;
let validateUserPermissionsMock: jest.SpiedFunction<typeof authzApi.validateUserPermissions>;

/** To use this: `const { mockShowToast } = initializeMocks()` and `expect(mockShowToast).toHaveBeenCalled()` */
let mockToastContext: ToastContextData = {
  showToast: jest.fn(),
  closeToast: jest.fn(),
  toastAction: undefined,
  toastMessage: null,
};

export interface RouteOptions {
  children?: React.ReactNode;
  /** The URL path, like '/libraries/:libraryId' */
  path?: string;
  /** The URL parameters, like {libraryId: 'lib:org:123'} */
  params?: Record<string, string>;
  /** and/or instead of specifying path and params, specify MemoryRouterProps */
  routerProps?: MemoryRouterProps;
}

export interface WrapperOptions {
  extraWrapper?: React.FunctionComponent<{ children: React.ReactNode; }>;
}

/**
 * This component works together with the custom `render()` method we have in
 * this file to provide whatever react-router context you need for your
 * component.
 *
 * In the simplest case, you don't need to worry about the router at all, so
 * just render your component using `render(<TheComponent />)`.
 *
 * The next simplest way to use it is to specify `path` (the route matching rule
 * that is normally used to determine when to show the component or its parent
 * page) and `params` like this:
 *
 * ```
 * render(<LibraryLayout />, { path: '/library/:libraryId/*', params: { libraryId: 'lib:Axim:testlib' } });
 * ```
 *
 * In this case, components that use the `useParams` hook will get the right
 * library ID, and we don't even have to mock anything.
 *
 * In other cases, such as when you have routes inside routes, you'll need to
 * set the router's `initialEntries` (URL history) prop yourself, like this:
 *
 * ```
 * render(<LibraryLayout />, {
 *   path: '/library/:libraryId/*',
 *   // The root component is mounted on the above path, as it is in the "real"
 *   // MFE. But to access the 'settings' sub-route/component for this test, we
 *   // need tospecify the URL like this:
 *   routerProps: { initialEntries: [`/library/${libraryId}/settings`] },
 * });
 * ```
 *
 * To render a tree of route objects (loaders, lazy routes, redirects), use `renderRoutes()` instead.
 */
const RouterAndRoute: React.FC<RouteOptions> = ({
  children,
  path = '/',
  params = {},
  routerProps = {},
}) => {
  if (Object.entries(params).length > 0 || path !== '/') {
    const newRouterProps = { ...routerProps };
    if (!routerProps.initialEntries) {
      // Substitute the params into the URL so '/library/:libraryId' becomes '/library/lib:org:123'
      let pathWithParams = generatePath(path, params);
      if (pathWithParams.endsWith('/*')) {
        // Some routes (that contain child routes) need to end with /* in the <Route> but not in the router
        pathWithParams = pathWithParams.substring(0, pathWithParams.length - 1);
      }
      newRouterProps.initialEntries = [pathWithParams];
    }
    return (
      <MemoryRouter {...newRouterProps}>
        <Routes>
          <Route path={path} element={children} />
        </Routes>
      </MemoryRouter>
    );
  }
  return <MemoryRouter {...routerProps}>{children}</MemoryRouter>;
};

/**
 * What the shell's `SiteProvider` gives a page: the `SiteContext` (kept up to date when the config or the user
 * changes), and inside it every app's `providers`, first app outermost, as its `CombinedAppProvider` does.
 * `SiteProvider` itself is not used: it renders nothing until the theme has loaded.
 */
const TestSiteProvider = ({ children }: { children: React.ReactNode; }) => {
  const [siteConfig, setSiteConfigState] = useState(getSiteConfig());
  const [authenticatedUser, setAuthenticatedUserState] = useState(getAuthenticatedUser());
  useSiteEvent(CONFIG_CHANGED, () => setSiteConfigState(getSiteConfig()));
  useSiteEvent(AUTHENTICATED_USER_CHANGED, () => setAuthenticatedUserState(getAuthenticatedUser()));
  const value = useMemo(
    () => ({ authenticatedUser, siteConfig, locale: 'en' }),
    [authenticatedUser, siteConfig],
  );
  const providers = (siteConfig.apps ?? []).flatMap(app => app.providers ?? []);
  return (
    <SiteContext.Provider value={value}>
      {providers.reduceRight<React.ReactNode>((acc, Provider) => <Provider>{acc}</Provider>, children)}
    </SiteContext.Provider>
  );
};

/**
 * Everything a page under Authoring's `Main` gets in a site, except the router: the shell's intl, error boundary,
 * site context and query client, and `Main`'s `CurrentAppProvider` (so `useAppConfig()` and `useAuthoringConfig()`
 * work) and toast context (a mock: see `initializeMocks()`).
 */
const AppProviders = ({ children }: { children: React.ReactNode; }) => (
  <IntlProvider locale="en" messages={{}}>
    <ErrorBoundary>
      <TestSiteProvider>
        <CurrentAppProvider appId={appId}>
          <QueryClientProvider client={queryClient}>
            <ToastContext.Provider value={mockToastContext}>
              {children}
            </ToastContext.Provider>
          </QueryClientProvider>
        </CurrentAppProvider>
      </TestSiteProvider>
    </ErrorBoundary>
  </IntlProvider>
);

/**
 * Build a `renderHook` wrapper that provides a React Query client.
 * Use when a test needs a QueryClient but does not need the full app wrapper
 * (e.g. no intl/router). Pairs with a module- or test-scoped QueryClient.
 */
export function makeQueryClientWrapper(
  client: QueryClient,
): React.FC<{ children: React.ReactNode; }> {
  const QueryClientWrapper = ({ children }: { children: React.ReactNode; }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return QueryClientWrapper;
}

function makeWrapper({ extraWrapper, ...routeArgs }: WrapperOptions & RouteOptions = {}) {
  const AllTheProviders = ({ children }) => (
    <AppProviders>
      <RouterAndRoute {...routeArgs}>
        {extraWrapper ? React.createElement(extraWrapper, undefined, children) : children}
      </RouterAndRoute>
    </AppProviders>
  );
  return AllTheProviders;
}

/**
 * Same as render() from `@testing-library/react` but this one provides all the
 * wrappers our React components need to render properly.
 */
function customRender(ui: React.ReactElement, options: WrapperOptions & RouteOptions = {}): RenderResult {
  return render(ui, { wrapper: makeWrapper(options) });
}

/**
 * Renders a tree of route objects (as in `src/routes.tsx`, or a part of it) through a memory router at `path`, with
 * the same providers as `render()`. Loaders, lazy routes and redirects run as in the site. If the routes include
 * `Main`, its own `CurrentAppProvider` and toast provider take over from the ones given here.
 *
 * Returns the render result, plus the `router` (to check `router.state.location`, or to `router.navigate()`).
 *
 * `basename` is the router's, as a site under a path gives it: `path` then starts with it.
 */
export function renderRoutes(
  routes: RoleRouteObject[],
  path: string,
  { extraWrapper, basename }: WrapperOptions & { basename?: string; } = {},
) {
  const router = createMemoryRouter(routes, { initialEntries: [path], basename });
  const routerElement = <RouterProvider router={router} />;
  return {
    ...render(
      <AppProviders>
        {extraWrapper ? React.createElement(extraWrapper, undefined, routerElement) : routerElement}
      </AppProviders>,
    ),
    router,
  };
}

let testAppCount = 0;

/**
 * Adds an app to the site config for the current test only, the way a plugin arrives: appended to `apps`, with its
 * own slot operations, providers and `config`. Call it in a test or a `beforeEach`, before rendering. Every call
 * adds another app; `src/setupTest.js` removes them all before the next test.
 *
 * The app gets an ID of its own unless one is given. Its `config`, if any, is registered, so `getAppConfig()` sees it.
 */
export function addTestApp(app: Omit<App, 'appId'> & { appId?: string; }) {
  const siteConfig = getSiteConfig();
  testAppCount += 1;
  const testApp: App = { appId: `${appId}.test${testAppCount}`, ...app };
  setSiteConfig({
    ...siteConfig,
    apps: [...(siteConfig.apps ?? []), testApp],
  });
  if (testApp.config) {
    mergeAppConfig(testApp.appId, testApp.config);
  }
}

/** Adds slot operations for the current test only, as the `slots` of an app of their own. */
export function addSlotOperations(slots: SlotOperation[]) {
  addTestApp({ slots });
}

/**
 * A user with every field frontend-base's `User` requires. Give only what the test cares about.
 *
 * Fields left out are neutral (not an administrator, no roles), as a field missing from a user was before.
 */
export function makeTestUser(user: Partial<User> = {}): User {
  return {
    userId: 3,
    username: 'abc123',
    email: 'abc123@example.com',
    name: 'Test User',
    administrator: false,
    roles: [],
    ...user,
  };
}

/** The user `initializeMocks()` authenticates when it is given none. */
export const defaultUser: User = makeTestUser({ administrator: true });

/**
 * Initialize common mocks that many of our React components will require.
 *
 * This should be called within each test case, or in `beforeEach()`.
 *
 * `user` is the authenticated user: `defaultUser` if not given, otherwise `makeTestUser(user)`. Config is left as it
 * is: see the top of this file.
 *
 * Returns the new `axiosMock` in case you need to mock out axios requests.
 */
export function initializeMocks({ user }: {
  user?: Partial<User>;
} = {}) {
  // `initializeMockApp()` merges the test site config back in, which would undo what the test set before calling
  // this. Config is reset before every test anyway, so keep what is there.
  const siteConfig = getSiteConfig();
  initializeMockApp({
    authenticatedUser: user ? makeTestUser(user) : defaultUser,
  });
  setSiteConfig(siteConfig);

  queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  // Authoring's query defaults (`src/queryClient.ts`) are not registered here on purpose: tests on `master` ran
  // without the one-hour `staleTime`, and prefix defaults would override `retry: false` above.

  axiosMock = new MockAdapter(getAuthenticatedHttpClient());

  // Many tests use waffle flags, so don't bother trying to load them from the (non-existent)
  // server during test runs. This avoids a lot of noisy 'Request failed with
  // status code 404' warnings. (Note this won't mock out course-specific requests)
  //
  // To override waffle flags for specific tests, just re-create this onGet mock
  // with new values within your test/beforeAll, or use mockWaffleFlags()
  // from src/data/apiHooks.mock.ts
  axiosMock.onGet(getApiWaffleFlagsUrl()).reply(200, {});

  // Reset `mockToastContext` for this current test
  mockToastContext = {
    showToast: jest.fn(),
    closeToast: jest.fn(),
    toastMessage: null,
    toastAction: undefined,
  };

  // Clear the call counts etc. of all mocks. This doesn't remove the mock's effects; just clears their history.
  jest.clearAllMocks();

  // Mock user permissions to avoid breaking tests that monitor axios calls
  // If needed, override the mockResolvedValue in your test
  validateUserPermissionsMock = jest.spyOn(authzApi, 'validateUserPermissions').mockResolvedValue({});

  return {
    axiosMock,
    mockShowToast: mockToastContext.showToast,
    mockCloseToast: mockToastContext.closeToast,
    mockToastAction: mockToastContext.toastAction,
    queryClient,
    validateUserPermissionsMock,
  };
}

export * from '@testing-library/react';
export { default as userEvent } from '@testing-library/user-event';
export { customRender as render, makeWrapper };

/** Simulate a real Axios error (such as we'd see in response to a 404) */
export function createAxiosError({ code, message, path }: { code: number; message: string; path: string; }) {
  const request = { path };
  const config = { headers: new AxiosHeaders() };
  const error = new AxiosError(
    `Mocked request failed with status code ${code}`,
    AxiosError.ERR_BAD_RESPONSE,
    config,
    request,
    {
      status: code,
      data: { detail: message },
      statusText: 'error',
      config,
      headers: {},
    },
  );
  return error;
}

/*
 * Utility to get the inner text of an element safely.
 */
const getInnerText = (element: Element | null): string => {
  if (!element) {
    return '';
  }
  return (element.textContent ?? '')
    .split('\n')
    .filter((text) => text && !/^\s+$/.test(text))
    .map((text) => text.trim())
    .join(' ');
};

/**
 * Returns a matcher for `getByText`/`findByText` that checks exact text match and element type.
 * - Requires specifying the element's nodeName (e.g. 'P', 'DIV').
 * - Uses exact string comparison (no regex).
 *
 * For partial/regex matching when text is split across child elements,
 * use `findByDeepTextContent` instead.
 */
export const matchInnerText = (
  nodeName: string,
  textToMatch: string,
) =>
(_: string, element: Element | null) =>
  !!element
  && element.nodeName === nodeName
  && getInnerText(element) === textToMatch;

/**
 * Finds the innermost element whose full textContent (normalized whitespace) matches a regex.
 * Unlike `matchInnerText`, this:
 * - Accepts a `RegExp` for partial/pattern matching.
 * - Does NOT require specifying the element type.
 * - Normalizes whitespace (collapses multiple spaces/newlines into one).
 * - Returns the deepest matching element (excludes elements where a direct child also matches).
 *
 * Useful when text is split across child elements (e.g. by an icon or inline tag).
 */
export const findByDeepTextContent = (pattern: RegExp) =>
  screen.findByText((_, el) => {
    if (!el) { return false; }
    const normalizedText = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (!pattern.test(normalizedText)) { return false; }
    return !Array.from(el.children).some(
      (child) => pattern.test(((child as Element).textContent ?? '').replace(/\s+/g, ' ').trim()),
    );
  });
