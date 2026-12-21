import { useEffect } from 'react';
import { Outlet, useMatches } from 'react-router-dom';
import fetchMock from 'fetch-mock-jest';
import {
  headerApp,
  helpWidgetId,
  mergeAppConfig,
  mergeSiteConfig,
  type RoleRouteObject,
  setActiveRouteRoles,
  shellApp,
  Slot,
  type SlotOperation,
  WidgetOperationTypes,
} from '@openedx/frontend-base';

import {
  adminConsoleRole,
  appId,
  authoringCourseRole,
  authoringEditorRole,
  authoringLibraryRole,
  authoringRole,
  authoringTaxonomyRole,
  studioHomeRole,
  studioLibrariesRole,
  studioTaxonomiesRole,
} from '@src/constants';
import { getApiWaffleFlagsUrl } from '@src/data/api';
import provides, { isStudioRoute } from '@src/provides';
import { getContentSearchConfigUrl } from '@src/search-manager/data/api';
import mockSearchResult from '@src/search-modal/__mocks__/search-result.json';
import { getStudioHomeApiUrl } from '@src/studio-home/data/api';
import { studioHomeQueryKeys } from '@src/studio-home/data/apiHooks';
import {
  addSlotOperations,
  addTestApp,
  initializeMocks,
  renderRoutes,
  screen,
  userEvent,
  waitFor,
  within,
} from '@src/testUtils';

import studioHeaderApp, {
  studioAdminTabWidgetId,
  studioCoursesTabWidgetId,
  studioLibrariesTabWidgetId,
  studioLogoWidgetId,
  studioMobileAdminTabWidgetId,
  studioMobileCoursesTabWidgetId,
  studioMobileLibrariesTabWidgetId,
  studioMobileLogoWidgetId,
  studioMobileSearchWidgetId,
  studioMobileTaxonomiesTabWidgetId,
  studioSearchWidgetId,
  studioTaxonomiesTabWidgetId,
} from './app';

/** Another app's role. Its route shows the Studio chrome only if that app lists it under the Studio roles key. */
const otherAppRole = 'org.example.role.other';

/** Sets the active route roles from the matched routes, as the shell does. */
const useRouteRoles = () => {
  const matches = useMatches();
  useEffect(() => {
    setActiveRouteRoles(matches.flatMap((match) => (match.handle as { roles?: string[]; } | undefined)?.roles ?? []));
  }, [matches]);
};

/** The shell's header as the shell's layout renders it, plus the mobile menu's links, shown when the menu opens. */
const Layout = () => {
  useRouteRoles();
  return (
    <>
      <Slot id="org.openedx.frontend.slot.header.main.v1" />
      <nav data-testid="mobile-menu">
        <Slot id="org.openedx.frontend.slot.header.mobileMenuLinks.v1" />
      </nav>
      <Outlet />
    </>
  );
};

/** Authoring's route roles, on the same routes as in Authoring, plus a route of another app. */
const routes: RoleRouteObject[] = [{
  element: <Layout />,
  children: [
    {
      path: '/',
      handle: { roles: [authoringRole] },
      children: [
        { path: 'home', handle: { roles: [studioHomeRole] }, element: null },
        { path: 'libraries', handle: { roles: [studioLibrariesRole] }, element: null },
        {
          path: 'course/:courseId',
          handle: { roles: [authoringCourseRole] },
          children: [
            { index: true, element: null },
            { path: 'settings/details', element: null },
            { path: 'editor/:blockType', handle: { roles: [authoringEditorRole] }, element: null },
          ],
        },
        { path: 'library/:libraryId', handle: { roles: [authoringLibraryRole] }, element: null },
        { path: 'taxonomies', handle: { roles: [studioTaxonomiesRole] }, element: null },
        { path: 'taxonomy/:taxonomyId', handle: { roles: [authoringTaxonomyRole] }, element: null },
      ],
    },
    { path: '/other', handle: { roles: [otherAppRole] }, element: null },
  ],
}];

const courseId = 'course-v1:org+101+run';
const libraryId = 'lib:org:lib1';
const adminConsoleUrl = 'http://admin.example.com/authz';

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];
let queryClient: ReturnType<typeof initializeMocks>['queryClient'];
let validateUserPermissionsMock: ReturnType<typeof initializeMocks>['validateUserPermissionsMock'];

beforeEach(() => {
  ({ axiosMock, queryClient, validateUserPermissionsMock } = initializeMocks());
  axiosMock.onGet(getStudioHomeApiUrl()).reply(200, { libraries_v2_enabled: true });
  // The shell's header, then Authoring: its routes, its `provides`, and the Studio header's operations.
  addTestApp(shellApp);
  addTestApp(headerApp);
  addTestApp({ routes, provides });
  addTestApp(studioHeaderApp);
});

afterEach(() => {
  setActiveRouteRoles([]);
});

const header = () => screen.getByRole('banner');
const mobileMenu = () => screen.getByTestId('mobile-menu');
const desktopTab = (name: string) => document.getElementById(`studio-tab-${name}`);
const mobileTab = (name: string) => document.getElementById(`studio-mobile-tab-${name}`);
const findDesktopTab = (name: string) =>
  waitFor(() => {
    const tab = desktopTab(name);
    expect(tab).not.toBeNull();
    return tab as HTMLElement;
  });

/** Waits for the Studio header's widgets to load, and for the Studio home data the Libraries tab reads. */
const waitForStudioHeader = async () => {
  await findDesktopTab('courses');
  await waitFor(() => expect(queryClient.getQueryState(studioHomeQueryKeys.home())?.status).toBe('success'));
};

/** Studio's logos: the desktop one, then the mobile one. */
const studioLogos = () => screen.queryAllByAltText('Studio edX');

describe('the Studio header app', () => {
  it('declares an operation for each widget, each conditioned on the Studio chrome', () => {
    const operations = studioHeaderApp.slots as (SlotOperation & { id: string; })[];
    expect(operations.map(({ slotId, id, op }) => [slotId, id, op])).toEqual([
      ['org.openedx.frontend.slot.header.desktopLeft.v1', studioLogoWidgetId, WidgetOperationTypes.REPLACE],
      ['org.openedx.frontend.slot.header.mobileCenter.v1', studioMobileLogoWidgetId, WidgetOperationTypes.REPLACE],
      ['org.openedx.frontend.slot.header.primaryLinks.v1', studioCoursesTabWidgetId, WidgetOperationTypes.APPEND],
      ['org.openedx.frontend.slot.header.primaryLinks.v1', studioLibrariesTabWidgetId, WidgetOperationTypes.APPEND],
      ['org.openedx.frontend.slot.header.primaryLinks.v1', studioTaxonomiesTabWidgetId, WidgetOperationTypes.APPEND],
      ['org.openedx.frontend.slot.header.primaryLinks.v1', studioAdminTabWidgetId, WidgetOperationTypes.APPEND],
      [
        'org.openedx.frontend.slot.header.mobileMenuLinks.v1',
        studioMobileCoursesTabWidgetId,
        WidgetOperationTypes.APPEND,
      ],
      [
        'org.openedx.frontend.slot.header.mobileMenuLinks.v1',
        studioMobileLibrariesTabWidgetId,
        WidgetOperationTypes.APPEND,
      ],
      [
        'org.openedx.frontend.slot.header.mobileMenuLinks.v1',
        studioMobileTaxonomiesTabWidgetId,
        WidgetOperationTypes.APPEND,
      ],
      [
        'org.openedx.frontend.slot.header.mobileMenuLinks.v1',
        studioMobileAdminTabWidgetId,
        WidgetOperationTypes.APPEND,
      ],
      ['org.openedx.frontend.slot.header.desktopRight.v1', studioSearchWidgetId, WidgetOperationTypes.INSERT_BEFORE],
      ['org.openedx.frontend.slot.header.mobileRight.v1', studioMobileSearchWidgetId, WidgetOperationTypes.PREPEND],
      ['org.openedx.frontend.slot.header.secondaryLinks.v1', helpWidgetId, WidgetOperationTypes.APPEND],
    ]);
    // The help button keeps the shell's own condition, which is Authoring's route role.
    operations.filter(({ id }) => id !== helpWidgetId).forEach(({ condition }) => {
      expect(condition).toEqual({ callback: isStudioRoute });
    });
    expect(operations.find(({ id }) => id === helpWidgetId)?.condition).toEqual({ active: [authoringRole] });
  });

  it('puts the help button on Authoring routes, linking to Authoring\'s SUPPORT_URL', async () => {
    mergeAppConfig(appId, { SUPPORT_URL: 'https://support.example.com' });
    renderRoutes(routes, '/home');

    await waitForStudioHeader();
    expect(within(header()).getByRole('link', { name: 'Help' })).toHaveAttribute('href', 'https://support.example.com');
  });

  describe('on an Authoring route', () => {
    it('replaces the shell\'s logos with Studio\'s, linking to Studio home', async () => {
      renderRoutes(routes, `/course/${courseId}`);

      await waitForStudioHeader();
      const logos = studioLogos();
      expect(logos).toHaveLength(2);
      logos.forEach((logo) => {
        expect(logo.closest('a')).toHaveAttribute('href', '/home');
        expect(logo.closest('a')).toHaveTextContent('Studio');
      });
    });

    it('shows the tabs, desktop and mobile, linking to their pages', async () => {
      mergeSiteConfig({ externalRoutes: [{ role: adminConsoleRole, url: adminConsoleUrl }] });
      axiosMock.onGet(getApiWaffleFlagsUrl()).reply(200, { enable_authz_course_authoring: true });
      validateUserPermissionsMock.mockResolvedValue({ canViewCourseTeam: true });
      renderRoutes(routes, '/home');

      const admin = await findDesktopTab('admin');
      expect(within(header()).getAllByRole('link').filter((link) => link.id.startsWith('studio-tab-'))).toEqual([
        desktopTab('courses'),
        desktopTab('libraries'),
        desktopTab('taxonomies'),
        admin,
      ]);
      expect(desktopTab('courses')).toHaveAttribute('href', '/home');
      expect(desktopTab('courses')).toHaveTextContent('Courses');
      expect(desktopTab('libraries')).toHaveAttribute('href', '/libraries');
      expect(desktopTab('libraries')).toHaveTextContent('Libraries');
      expect(desktopTab('taxonomies')).toHaveAttribute('href', '/taxonomies');
      expect(desktopTab('taxonomies')).toHaveTextContent('Taxonomies');
      expect(admin).toHaveAttribute('href', adminConsoleUrl);
      expect(admin).toHaveAttribute('target', '_blank');
      expect(admin).toHaveAccessibleName('Admin in a new tab');

      const mobileLinks = within(mobileMenu()).getAllByRole('link');
      ['courses', 'libraries', 'taxonomies', 'admin'].forEach((name) => {
        expect(mobileLinks).toContain(mobileTab(name));
        expect(mobileTab(name)).toHaveAttribute('href', desktopTab(name)?.getAttribute('href'));
      });
    });
  });

  describe('on another app\'s route', () => {
    it('leaves the shell\'s header as it is', async () => {
      mergeAppConfig(appId, { SUPPORT_URL: 'https://support.example.com' });
      renderRoutes(routes, '/other');

      await screen.findByRole('banner');
      expect(studioLogos()).toHaveLength(0);
      expect(screen.getAllByRole('img').length).toBeGreaterThan(0); // The shell's logos
      expect(document.querySelectorAll('[id^="studio-tab-"], [id^="studio-mobile-tab-"]')).toHaveLength(0);
      expect(within(header()).queryByRole('link', { name: 'Help' })).toBeNull();
    });

    it('shows the Studio chrome when that app lists its route role under the Studio roles key', async () => {
      // The key is spelled out, as another app would do it without importing from Authoring.
      addTestApp({ provides: { 'org.openedx.frontend.provides.authoring.studioRoles.v1': [otherAppRole] } });
      mergeAppConfig(appId, { SUPPORT_URL: 'https://support.example.com' });
      renderRoutes(routes, '/other');

      await waitForStudioHeader();
      expect(studioLogos()).toHaveLength(2);
      expect(desktopTab('courses')).not.toHaveAttribute('aria-current');
      expect(mobileTab('courses')).not.toBeNull();
      // Each app adds its own help button, so Authoring's does not show here.
      expect(within(header()).queryByRole('link', { name: 'Help' })).toBeNull();
    });
  });

  describe('on a chromeless Authoring route', () => {
    it('shows no header at all', async () => {
      renderRoutes(routes, `/course/${courseId}/editor/html`);

      // This test's layout always renders the mobile menu links. The shell's own layout shows no header here.
      await waitFor(() => expect(mobileTab('courses')).not.toBeNull());
      expect(screen.queryByRole('banner')).toBeNull();
      expect(desktopTab('courses')).toBeNull();
      expect(studioLogos()).toHaveLength(0);
    });
  });

  describe('the current tab', () => {
    const currentTabs = () => (
      ['courses', 'libraries', 'taxonomies'].filter((name) => desktopTab(name)?.getAttribute('aria-current') === 'page')
    );
    const currentMobileTabs = () => (
      ['courses', 'libraries', 'taxonomies'].filter((name) => mobileTab(name)?.getAttribute('aria-current') === 'page')
    );

    it.each([
      ['/home', 'courses'],
      [`/course/${courseId}`, 'courses'],
      [`/course/${courseId}/settings/details`, 'courses'],
      ['/libraries', 'libraries'],
      [`/library/${libraryId}`, 'libraries'],
      ['/taxonomies', 'taxonomies'],
      ['/taxonomy/1', 'taxonomies'],
    ])('on %s is %s', async (path, current) => {
      renderRoutes(routes, path);

      await waitForStudioHeader();
      await findDesktopTab('taxonomies');
      expect(currentTabs()).toEqual([current]);
      expect(desktopTab(current)).toHaveClass('active');
      expect(currentMobileTabs()).toEqual([current]);
    });
  });

  describe('the Libraries tab', () => {
    it('is not shown when libraries are not enabled', async () => {
      axiosMock.onGet(getStudioHomeApiUrl()).reply(200, { libraries_v2_enabled: false });
      renderRoutes(routes, '/home');

      await waitForStudioHeader();
      expect(desktopTab('libraries')).toBeNull();
      expect(mobileTab('libraries')).toBeNull();
    });

    it('is shown when libraries are enabled', async () => {
      renderRoutes(routes, '/home');

      expect(await findDesktopTab('libraries')).toBeVisible();
      expect(mobileTab('libraries')).not.toBeNull();
    });
  });

  describe('the Taxonomies tab', () => {
    it('is not shown when the taxonomy pages are not enabled', async () => {
      mergeAppConfig(appId, { ENABLE_TAGGING_TAXONOMY_PAGES: false });
      renderRoutes(routes, '/home');

      await waitForStudioHeader();
      expect(desktopTab('taxonomies')).toBeNull();
      expect(mobileTab('taxonomies')).toBeNull();
    });

    it('is shown when the taxonomy pages are enabled', async () => {
      mergeAppConfig(appId, { ENABLE_TAGGING_TAXONOMY_PAGES: true });
      renderRoutes(routes, '/home');

      expect(await findDesktopTab('taxonomies')).toBeVisible();
      expect(mobileTab('taxonomies')).not.toBeNull();
    });
  });

  describe('the Admin tab', () => {
    const waitForPermissions = () => waitFor(() => expect(validateUserPermissionsMock).toHaveBeenCalled());

    it('is not shown when the Admin Console role does not resolve, and asks Studio nothing', async () => {
      axiosMock.onGet(getApiWaffleFlagsUrl()).reply(200, { enable_authz_course_authoring: true });
      validateUserPermissionsMock.mockResolvedValue({ canViewCourseTeam: true, canViewLibraryTeam: true });
      renderRoutes(routes, '/home');

      await waitForStudioHeader();
      expect(desktopTab('admin')).toBeNull();
      expect(mobileTab('admin')).toBeNull();
      expect(validateUserPermissionsMock).not.toHaveBeenCalled();
    });

    it('is not shown when authz is not enabled', async () => {
      mergeSiteConfig({ externalRoutes: [{ role: adminConsoleRole, url: adminConsoleUrl }] });
      validateUserPermissionsMock.mockResolvedValue({ canViewCourseTeam: true, canViewLibraryTeam: true });
      renderRoutes(routes, '/home');

      await waitForStudioHeader();
      await waitFor(() => expect(axiosMock.history.get.map(({ url }) => url)).toContain(getApiWaffleFlagsUrl()));
      expect(desktopTab('admin')).toBeNull();
      expect(validateUserPermissionsMock).not.toHaveBeenCalled();
    });

    it('is not shown to a user who cannot view any team', async () => {
      mergeSiteConfig({ externalRoutes: [{ role: adminConsoleRole, url: adminConsoleUrl }] });
      axiosMock.onGet(getApiWaffleFlagsUrl()).reply(200, { enable_authz_course_authoring: true });
      validateUserPermissionsMock.mockResolvedValue({ canViewCourseTeam: false, canViewLibraryTeam: false });
      renderRoutes(routes, '/home');

      await waitForStudioHeader();
      await waitForPermissions();
      expect(desktopTab('admin')).toBeNull();
      expect(mobileTab('admin')).toBeNull();
    });

    it.each([
      [{ canViewCourseTeam: true, canViewLibraryTeam: false }],
      [{ canViewCourseTeam: false, canViewLibraryTeam: true }],
    ])('is shown to a user who can view a team (%p)', async (permissions) => {
      mergeSiteConfig({ externalRoutes: [{ role: adminConsoleRole, url: adminConsoleUrl }] });
      axiosMock.onGet(getApiWaffleFlagsUrl()).reply(200, { enable_authz_course_authoring: true });
      validateUserPermissionsMock.mockResolvedValue(permissions);
      renderRoutes(routes, '/home');

      expect(await findDesktopTab('admin')).toHaveAttribute('href', adminConsoleUrl);
      expect(mobileTab('admin')).not.toBeNull();
    });
  });

  it('lets a site remove a tab by its widget ID', async () => {
    addSlotOperations([{
      slotId: 'org.openedx.frontend.slot.header.primaryLinks.v1',
      op: WidgetOperationTypes.REMOVE,
      relatedId: studioCoursesTabWidgetId,
    }]);
    renderRoutes(routes, '/home');

    await findDesktopTab('libraries');
    expect(desktopTab('courses')).toBeNull();
    expect(mobileTab('courses')).not.toBeNull();
  });
});

describe('the search button', () => {
  const searchButton = () => document.getElementById('studio-search-button');
  const mobileSearchButton = () => document.getElementById('studio-mobile-search-button');
  const findSearchButton = () =>
    waitFor(() => {
      const button = searchButton();
      expect(button).not.toBeNull();
      return button as HTMLElement;
    });
  const searchEndpoint = 'http://mock.meilisearch.local/multi-search';
  const resultCourseId = 'course-v1:SampleTaxonomyOrg1+STC1+2023_1';

  beforeEach(() => {
    // Set the way the LMS delivers it: a string in the common app config, not in Authoring's own config.
    mergeSiteConfig({ commonAppConfig: { MEILISEARCH_ENABLED: 'true' } });
    axiosMock.onGet(getContentSearchConfigUrl()).reply(200, {
      url: 'http://mock.meilisearch.local',
      index_name: 'studio',
      api_key: 'test-key',
    });
    // The Meilisearch client uses fetch. Every search gets the same result, with its query and highlights filled in.
    fetchMock.post(searchEndpoint, (_url, req) => {
      const query = JSON.parse((req.body ?? '') as string)?.queries[0]?.q ?? '';
      mockSearchResult.results[0].query = query;
      mockSearchResult.results[0]?.hits.forEach((hit) => {
        // eslint-disable-next-line no-underscore-dangle, no-param-reassign
        (hit as Record<string, unknown>)._formatted = { ...hit };
      });
      return mockSearchResult;
    });
  });

  afterEach(() => {
    fetchMock.mockReset();
  });

  /** The filters of each search made so far, flattened. */
  const searchFilters = (): string[][] =>
    fetchMock.calls(searchEndpoint).map(([, init]) => (
      [JSON.parse((init?.body ?? '') as string).queries[0].filter].flat(Infinity)
    ));

  describe('on an Authoring route', () => {
    it('is on the right side of the desktop header, before its secondary links, and of the mobile header', async () => {
      renderRoutes(routes, '/home');

      const button = await findSearchButton();
      expect(button).toHaveAccessibleName('Search content');
      // An icon button goes next to the secondary links, which are a row of text links, not among them.
      const secondaryLinks = header().querySelector('.secondary-nav-links');
      expect(secondaryLinks).not.toBeNull();
      expect(secondaryLinks).not.toContainElement(button);
      expect(button.compareDocumentPosition(secondaryLinks!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(mobileSearchButton()).toHaveAccessibleName('Search content');
      expect(within(header()).getAllByRole('button', { name: 'Search content' })).toEqual([
        button,
        mobileSearchButton(),
      ]);
    });

    it('is not shown when Meilisearch is not enabled', async () => {
      mergeSiteConfig({ commonAppConfig: { MEILISEARCH_ENABLED: 'false' } });
      renderRoutes(routes, '/home');

      await waitForStudioHeader();
      expect(searchButton()).toBeNull();
      expect(mobileSearchButton()).toBeNull();
    });
  });

  it('is not shown on another app\'s route', async () => {
    renderRoutes(routes, '/other');

    await screen.findByRole('banner');
    // Give the header's lazy widgets time to load, in case they were added.
    await waitFor(() => expect(screen.getAllByRole('img').length).toBeGreaterThan(0));
    expect(searchButton()).toBeNull();
    expect(mobileSearchButton()).toBeNull();
  });

  it('is shown on another app\'s route when that app lists its route role under the Studio roles key', async () => {
    addTestApp({ provides: { 'org.openedx.frontend.provides.authoring.studioRoles.v1': [otherAppRole] } });
    renderRoutes(routes, '/other');

    expect(await findSearchButton()).toBeVisible();
  });

  it('is not shown on a chromeless Authoring route', async () => {
    renderRoutes(routes, `/course/${courseId}/editor/html`);

    await waitFor(() => expect(mobileTab('courses')).not.toBeNull());
    expect(searchButton()).toBeNull();
    expect(mobileSearchButton()).toBeNull();
  });

  it('opens the search with focus in its field, and closes on Escape, returning focus to the button', async () => {
    const user = userEvent.setup();
    renderRoutes(routes, '/home');

    const button = await findSearchButton();
    expect(screen.queryByRole('dialog')).toBeNull();
    await user.click(button);

    const dialog = await screen.findByRole('dialog', { name: 'Search' });
    await waitFor(() => expect(within(dialog).getByRole('searchbox')).toHaveFocus());

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(button).toHaveFocus());
  });

  it('closes with the modal\'s close button', async () => {
    const user = userEvent.setup();
    renderRoutes(routes, '/home');

    await user.click(await findSearchButton());
    const dialog = await screen.findByRole('dialog', { name: 'Search' });
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('opens from the mobile header too', async () => {
    const user = userEvent.setup();
    renderRoutes(routes, '/home');

    await findSearchButton();
    await user.click(mobileSearchButton() as HTMLElement);

    expect(await screen.findByRole('dialog', { name: 'Search' })).toBeInTheDocument();
  });

  describe('scope', () => {
    it.each([
      `/course/${courseId}`,
      `/course/${courseId}/settings/details`,
    ])('is the course on %s', async (path) => {
      const user = userEvent.setup();
      renderRoutes(routes, path);

      await user.click(await findSearchButton());
      const dialog = await screen.findByRole('dialog', { name: 'Search' });

      expect(within(dialog).getByText('This course')).toBeInTheDocument();
      expect(within(dialog).queryByText('All courses')).toBeNull();
      await waitFor(() => expect(searchFilters().length).toBeGreaterThan(0));
      searchFilters().forEach((filter) => expect(filter).toContain(`context_key = "${courseId}"`));
    });

    it.each([
      '/home',
      '/libraries',
      `/library/${libraryId}`,
      '/taxonomies',
      '/taxonomy/1',
    ])('is everything on %s', async (path) => {
      const user = userEvent.setup();
      renderRoutes(routes, path);

      await user.click(await findSearchButton());
      const dialog = await screen.findByRole('dialog', { name: 'Search' });

      expect(within(dialog).getByText('All courses')).toBeInTheDocument();
      expect(within(dialog).queryByText('This course')).toBeNull();
      await waitFor(() => expect(searchFilters().length).toBeGreaterThan(0));
      searchFilters().forEach((filter) => {
        expect(filter).toContain('type = "course_block"');
        expect(filter.some((term) => term.includes('context_key'))).toBe(false);
      });
    });
  });

  it('follows a result in the client, closing the search', async () => {
    const user = userEvent.setup();
    const { router } = renderRoutes(routes, '/home');

    await user.click(await findSearchButton());
    const dialog = await screen.findByRole('dialog', { name: 'Search' });
    await user.type(within(dialog).getByRole('searchbox'), 'giraffe');
    const [result] = await within(dialog).findAllByRole('button', { name: /Section 1/ });
    await user.click(result);

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(router.state.location.pathname).toBe(`/course/${resultCourseId}`);
    expect(router.state.location.search).toBe(
      '?show=block-v1%3ASampleTaxonomyOrg1%2BSTC1%2B2023_1%2Btype%40chapter%2Bblock%40c7077c8cafcf420dbc0b440bf27bad04',
    );
    // Navigation stays in the same router, so the header and its search button are still there.
    expect(searchButton()).not.toBeNull();
  });
});
