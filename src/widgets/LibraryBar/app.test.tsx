import { useEffect } from 'react';
import {
  Outlet,
  useLocation,
  useMatches,
  useParams,
} from 'react-router-dom';
import {
  getActiveRoles,
  headerApp,
  LayoutOperationTypes,
  LinkMenuItem,
  mergeSiteConfig,
  type RoleRouteObject,
  setActiveRouteRoles,
  shellApp,
  Slot,
  type SlotOperation,
  WidgetOperationTypes,
} from '@openedx/frontend-base';
import { NavDropdown } from '@openedx/paragon';

import {
  adminConsoleRole,
  appId,
  authoringCourseRole,
  authoringEditorRole,
  authoringEmbedRole,
  authoringLibraryRole,
  authoringRole,
  studioLibrariesRole,
} from '@src/constants';
import { getApiWaffleFlagsUrl, getCourseDetailsUrl } from '@src/data/api';
import { getContentLibraryApiUrl } from '@src/library-authoring/data/api';
import { useContentLibrary } from '@src/library-authoring/data/apiHooks';
import provides from '@src/provides';
import { authoringQueryDefaults, registerAuthoringQueryDefaults } from '@src/queryClient';
import studioHomeMock from '@src/studio-home/__mocks__/studioHomeMock';
import { getStudioHomeApiUrl } from '@src/studio-home/data/api';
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
import courseBarApp from '@src/widgets/CourseBar/app';

import libraryBarApp, {
  libraryBarSettingsMenuWidgetId,
  libraryBarToolsMenuWidgetId,
  libraryBarWidgetId,
} from './app';
import { libraryBarMenusSlotId } from './slots/LibraryBarMenusSlot';
import { libraryBarSettingsMenuSlotId } from './slots/LibraryBarSettingsMenuSlot';
import { libraryBarToolsMenuSlotId } from './slots/LibraryBarToolsMenuSlot';

/** Sets the active route roles from the matched routes, as the shell does. */
const useRouteRoles = () => {
  const matches = useMatches();
  useEffect(() => {
    setActiveRouteRoles(matches.flatMap((match) => (match.handle as { roles?: string[]; } | undefined)?.roles ?? []));
  }, [matches]);
};

const headerSlotId = 'org.openedx.frontend.slot.header.main.v1';
const barSlotId = 'org.openedx.frontend.slot.header.courseNavigationBar.v1';

/** The shell's header slot and the slots for bars under it, as the shell's layout renders them. */
const Layout = () => {
  useRouteRoles();
  return (
    <>
      <div data-testid="shell-header-slots">
        <Slot id={headerSlotId} />
        <Slot id="org.openedx.frontend.slot.header.masqueradeBar.v1" />
        <Slot id={barSlotId} />
      </div>
      <Outlet />
    </>
  );
};

/** A library page: it loads the library, as `LibraryLayout` does for every page under `library/:libraryId`. */
const LibraryPage = () => {
  const { libraryId } = useParams();
  const { search } = useLocation();
  useContentLibrary(libraryId);
  return <span data-testid="page-search">{search}</span>;
};

/** Authoring's route roles, on the same routes as in Authoring. */
const routes: RoleRouteObject[] = [{
  element: <Layout />,
  children: [{
    path: '/',
    handle: { roles: [authoringRole] },
    children: [
      { path: 'libraries', handle: { roles: [studioLibrariesRole] }, element: null },
      { path: 'libraries-v1/migrate', handle: { roles: [studioLibrariesRole] }, element: null },
      { path: 'library/create', handle: { roles: [studioLibrariesRole] }, element: null },
      {
        path: 'library/:libraryId',
        handle: { roles: [authoringLibraryRole] },
        element: (
          <>
            <LibraryPage />
            <Outlet />
          </>
        ),
        children: [
          { path: ':selectedItemId?', element: null },
          { path: 'components/:selectedItemId?', element: null },
          { path: 'collection/:collectionId/:selectedItemId?', element: null },
          { path: 'unit/:containerId/:selectedItemId?/:index?', element: null },
          { path: 'backup', element: null },
          { path: 'import', element: null },
          { path: 'import/:courseId/:migrationTaskId', element: null },
        ],
      },
      { path: 'course/:courseId', handle: { roles: [authoringCourseRole] }, element: null },
      { path: 'component-picker', handle: { roles: [authoringEmbedRole] }, element: null },
      { path: 'legacy/preview-changes/:usageKey', handle: { roles: [authoringEmbedRole] }, element: null },
    ],
  }],
}];

const libraryId = 'lib:OrgX:lib1';
const libraryData = {
  id: libraryId,
  org: 'OrgX',
  slug: 'lib1',
  title: 'A Library of Things',
  can_edit_library: true,
};
const courseId = 'course-v1:OrgX+CS101+2026_T1';

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];
let queryClient: ReturnType<typeof initializeMocks>['queryClient'];

beforeEach(() => {
  ({ axiosMock, queryClient } = initializeMocks());
  axiosMock.onGet(getContentLibraryApiUrl(libraryId)).reply(200, libraryData);
  axiosMock.onGet(getStudioHomeApiUrl()).reply(200, studioHomeMock);
  axiosMock.onGet(getCourseDetailsUrl(courseId, 'abc123')).reply(200, {
    course_id: courseId,
    name: 'Introduction to Things',
    number: 'CS101',
    org: 'OrgX',
  });
  axiosMock.onGet(getApiWaffleFlagsUrl(courseId)).reply(200, {});
  // The shell's header, and the shell's own widget in the bar slot (Learning's course tabs). Then Authoring's routes,
  // its `provides`, and both bars' operations.
  addTestApp(shellApp);
  addTestApp({ slots: (headerApp.slots ?? []).filter(({ slotId }) => slotId === barSlotId) });
  addTestApp({ routes, provides });
  addTestApp(courseBarApp);
  addTestApp(libraryBarApp);
});

afterEach(() => {
  setActiveRouteRoles([]);
});

const bar = () => document.getElementById('studio-context-bar');
const findBar = () =>
  waitFor(() => {
    expect(bar()).not.toBeNull();
    return bar() as HTMLElement;
  });
const findIdentity = () => screen.findByTestId('course-lock-up-block');
const toggle = (name: string) => document.getElementById(`context-bar-${name}-menu`);
const findToggle = (name: string) =>
  waitFor(() => {
    expect(toggle(name)).not.toBeNull();
    return toggle(name) as HTMLElement;
  });

/** Opens a menu, and returns its items' links. */
const openMenu = async (name: string) => {
  const menuToggle = await findToggle(name);
  await userEvent.click(menuToggle);
  const menu = await waitFor(() => {
    const element = document.querySelector(`.dropdown-menu[aria-labelledby="${menuToggle.id}"]`);
    expect(element).not.toBeNull();
    return element as HTMLElement;
  });
  return within(menu).getAllByRole('link');
};

const libraryRequests = () => axiosMock.history.get.filter(({ url }) => url === getContentLibraryApiUrl(libraryId));

describe('the library bar app', () => {
  it('appends the bar under the shell\'s header on library routes but the chromeless ones, and its menus to its slot', () => {
    const operations = libraryBarApp.slots as (SlotOperation & { id: string; })[];
    expect(operations.map(({ slotId, id, op }) => [slotId, id, op])).toEqual([
      ['org.openedx.frontend.slot.header.courseNavigationBar.v1', libraryBarWidgetId, WidgetOperationTypes.APPEND],
      [libraryBarMenusSlotId, libraryBarSettingsMenuWidgetId, WidgetOperationTypes.APPEND],
      [libraryBarMenusSlotId, libraryBarToolsMenuWidgetId, WidgetOperationTypes.APPEND],
    ]);
    expect(operations[0].condition).toEqual({
      active: [authoringLibraryRole],
      inactive: [authoringEditorRole, authoringEmbedRole],
    });
  });

  describe('where it shows', () => {
    it.each([
      [`/library/${libraryId}`],
      [`/library/${libraryId}/components`],
      [`/library/${libraryId}/collection/col1`],
      [`/library/${libraryId}/unit/lct:OrgX:lib1:unit:u1`],
      [`/library/${libraryId}/backup`],
      [`/library/${libraryId}/import`],
      [`/library/${libraryId}/import/${courseId}/task1`],
    ])('shows on %s, under the shell\'s header, and alone', async (path) => {
      renderRoutes(routes, path);

      await findIdentity();
      const contextBar = bar() as HTMLElement;
      expect(contextBar).toHaveAttribute('data-context', 'library');
      expect(contextBar).toHaveAccessibleName('Library');
      expect(screen.getByRole('banner').compareDocumentPosition(contextBar))
        .toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      // Never with the course bar.
      expect(document.querySelectorAll('#studio-context-bar')).toHaveLength(1);
      expect(document.querySelector('[data-context="course"]')).toBeNull();
    });

    it.each([
      ['the Libraries page', '/libraries', studioLibrariesRole],
      ['the legacy libraries migration page', '/libraries-v1/migrate', studioLibrariesRole],
      ['the new library page', '/library/create', studioLibrariesRole],
      ['the component picker', '/component-picker', authoringEmbedRole],
      ['the legacy changes preview', `/legacy/preview-changes/lb:${libraryId}:html:1`, authoringEmbedRole],
    ])('is absent on %s', async (_name, path, role) => {
      renderRoutes(routes, path);

      // If the bar applied here, it (or its placeholder while its code loads) would show once the route's roles apply.
      await waitFor(() => expect(getActiveRoles()).toContain(role));
      expect(bar()).toBeNull();
      expect(axiosMock.history.get.filter(({ url }) => url?.includes('/api/libraries/v2/'))).toEqual([]);
    });

    it('leaves a course route to the course bar', async () => {
      renderRoutes(routes, `/course/${courseId}`);

      expect(await findBar()).toHaveAttribute('data-context', 'course');
      await findIdentity();
      expect(document.querySelectorAll('#studio-context-bar')).toHaveLength(1);
      expect(document.querySelector('[data-context="library"]')).toBeNull();
      expect(libraryRequests()).toEqual([]);
    });

    it('is absent when the library cannot be loaded', async () => {
      // Turn off retries for the failed query.
      registerAuthoringQueryDefaults(queryClient);
      queryClient.setQueryDefaults([appId], { ...authoringQueryDefaults, retry: false });
      axiosMock.onGet(getContentLibraryApiUrl(libraryId)).reply(404);
      renderRoutes(routes, `/library/${libraryId}`);

      await waitFor(() => expect(libraryRequests()).toHaveLength(1));
      await waitFor(() => expect(bar()).toBeNull());
    });
  });

  describe('the slot for bars under the shell\'s header', () => {
    it('holds the bar alone: the shell\'s course tabs are not on for Studio\'s routes', async () => {
      renderRoutes(routes, `/library/${libraryId}`);

      await findIdentity();
      expect(screen.getByTestId('shell-header-slots').lastElementChild).toBe(bar());
      expect(screen.queryByRole('navigation', { name: 'Course Navigation Bar' })).toBeNull();
      expect(axiosMock.history.get.filter(({ url }) => url?.includes('/api/course_home/'))).toEqual([]);
    });

    it('keeps the bar when a site replaces the header with its own', async () => {
      // Replacing the header slot's layout means none of the slot's widgets render, the shell's header included.
      addSlotOperations([{
        slotId: headerSlotId,
        op: LayoutOperationTypes.REPLACE,
        element: <header>A site&apos;s own header</header>,
      }]);
      renderRoutes(routes, `/library/${libraryId}`);

      await findIdentity();
      const header = screen.getByRole('banner');
      expect(header).toHaveTextContent('A site\'s own header');
      expect(header.compareDocumentPosition(bar() as HTMLElement)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });
  });

  describe('the identity block', () => {
    it('shows the org and slug, then the title, linking to the library\'s home', async () => {
      renderRoutes(routes, `/library/${libraryId}/backup`);

      const identity = await findIdentity();
      expect(identity).toHaveAttribute('href', `/library/${libraryId}`);
      expect(identity).toHaveAccessibleName('OrgX lib1 A Library of Things');
      expect(within(identity).getByTestId('course-org-number')).toHaveTextContent(/^OrgX lib1$/);
      expect(within(identity).getByTestId('course-title')).toHaveTextContent(/^A Library of Things$/);
    });

    it('carries the full title in `title`, for a title too long to show', async () => {
      const longTitle = 'A library title long enough that the bar has to cut it short with an ellipsis, '.repeat(3);
      axiosMock.onGet(getContentLibraryApiUrl(libraryId)).reply(200, { ...libraryData, title: longTitle });
      renderRoutes(routes, `/library/${libraryId}`);

      const title = within(await findIdentity()).getByTestId('course-title');
      expect(title).toHaveAttribute('title', longTitle);
      expect(title).toHaveClass('text-truncate');
    });

    it('holds its place while the library loads, and shows no menus yet', async () => {
      let respond: (value: [number, object]) => void = () => {};
      axiosMock.onGet(getContentLibraryApiUrl(libraryId)).reply(() =>
        new Promise((resolve) => {
          respond = resolve;
        })
      );
      renderRoutes(routes, `/library/${libraryId}`);

      const contextBar = await findBar();
      await waitFor(() => expect(within(contextBar).getByTestId('context-bar-loading')).toBeInTheDocument());
      expect(screen.queryByTestId('course-lock-up-block')).toBeNull();
      expect(within(contextBar).queryAllByRole('button')).toEqual([]);

      respond([200, libraryData]);
      await findIdentity();
      expect(screen.queryByTestId('context-bar-loading')).toBeNull();
      await findToggle('tools');
    });
  });

  describe('the library\'s data', () => {
    it('is loaded once, for the page and the bar', async () => {
      renderRoutes(routes, `/library/${libraryId}`);

      await findIdentity();
      await openMenu('settings');
      expect(libraryRequests()).toHaveLength(1);
    });
  });

  describe('the menus', () => {
    it('shows Settings and Tools, in order, with stable toggle IDs', async () => {
      renderRoutes(routes, `/library/${libraryId}`);

      await findToggle('tools');
      const toggles = within(bar() as HTMLElement).getAllByRole('button');
      expect(toggles.map(({ id }) => id)).toEqual([
        'context-bar-settings-menu',
        'context-bar-tools-menu',
      ]);
      expect(toggles.map((element) => element.textContent)).toEqual(['Settings', 'Tools']);
    });

    it('lists the Tools menu\'s items as router links, in order', async () => {
      renderRoutes(routes, `/library/${libraryId}`);

      const links = await openMenu('tools');
      expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
        ['Back up to local archive', `/library/${libraryId}/backup`],
        ['Import', `/library/${libraryId}/import`],
      ]);
      links.forEach((link) => expect(link).toHaveClass('dropdown-item'));
    });

    it('opens the team modal of the page the user is on from "Library Team"', async () => {
      renderRoutes(routes, `/library/${libraryId}/components?q=video`);

      const links = await openMenu('settings');
      expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
        ['Library Team', `/library/${libraryId}/components?q=video&sa=manage-team`],
      ]);
      await userEvent.click(links[0]);
      // Followed in the client: the page sees the modal's parameter, and nothing is loaded again.
      await waitFor(() => expect(screen.getByTestId('page-search')).toHaveTextContent('?q=video&sa=manage-team'));
      expect(libraryRequests()).toHaveLength(1);
    });

    it('links "Library Team" to the Admin Console, when the site has one', async () => {
      mergeSiteConfig({ externalRoutes: [{ role: adminConsoleRole, url: 'http://admin.example.com/authz' }] });
      renderRoutes(routes, `/library/${libraryId}`);

      const links = await openMenu('settings');
      expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
        ['Library Team', `http://admin.example.com/authz?scope=${encodeURIComponent(libraryId)}`],
      ]);
    });

    it('hides the Settings menu from a user who cannot edit the library, without an Admin Console', async () => {
      axiosMock.onGet(getContentLibraryApiUrl(libraryId)).reply(200, { ...libraryData, can_edit_library: false });
      renderRoutes(routes, `/library/${libraryId}`);

      await findToggle('tools');
      expect(toggle('settings')).toBeNull();
    });

    it('shows the Settings menu to a user who cannot edit the library, with an Admin Console', async () => {
      mergeSiteConfig({ externalRoutes: [{ role: adminConsoleRole, url: 'http://admin.example.com/authz' }] });
      axiosMock.onGet(getContentLibraryApiUrl(libraryId)).reply(200, { ...libraryData, can_edit_library: false });
      renderRoutes(routes, `/library/${libraryId}`);

      expect((await openMenu('settings')).map((link) => link.textContent)).toEqual(['Library Team']);
    });

    it('shows an item a plugin appends to a menu', async () => {
      const PluginItem = ({ libraryId: id }: { libraryId: string; }) => (
        <LinkMenuItem variant="navDropdownItem" url={`/library/${id}/reports`} label="Reports" />
      );
      addSlotOperations([{
        slotId: libraryBarToolsMenuSlotId,
        id: 'org.example.widget.reports',
        op: WidgetOperationTypes.APPEND,
        component: PluginItem,
      }]);
      renderRoutes(routes, `/library/${libraryId}`);

      const links = await openMenu('tools');
      expect(links[links.length - 1]).toHaveTextContent('Reports');
      expect(links[links.length - 1]).toHaveAttribute('href', `/library/${libraryId}/reports`);
    });

    it('shows the Settings menu to a read-only user when a plugin adds an item to it', async () => {
      axiosMock.onGet(getContentLibraryApiUrl(libraryId)).reply(200, { ...libraryData, can_edit_library: false });
      addSlotOperations([{
        slotId: libraryBarSettingsMenuSlotId,
        id: 'org.example.widget.mySettings',
        op: WidgetOperationTypes.APPEND,
        element: <LinkMenuItem variant="navDropdownItem" url="https://example.com/settings" label="My settings" />,
      }]);
      renderRoutes(routes, `/library/${libraryId}`);

      expect((await openMenu('settings')).map((link) => link.textContent)).toEqual(['My settings']);
    });

    it('lets a site add a menu and remove a built-in one', async () => {
      const ReportsMenu = ({ libraryId: id }: { libraryId: string; }) => (
        <NavDropdown id="reports-menu" title="Reports">
          <LinkMenuItem variant="navDropdownItem" url={`/library/${id}/reports`} label="All reports" />
        </NavDropdown>
      );
      addSlotOperations([
        {
          slotId: libraryBarMenusSlotId,
          op: WidgetOperationTypes.REMOVE,
          relatedId: libraryBarToolsMenuWidgetId,
        },
        {
          slotId: libraryBarMenusSlotId,
          id: 'org.example.widget.reportsMenu',
          op: WidgetOperationTypes.APPEND,
          component: ReportsMenu,
        },
      ]);
      renderRoutes(routes, `/library/${libraryId}`);

      await findToggle('settings');
      await waitFor(() => expect(document.getElementById('reports-menu')).not.toBeNull());
      expect(within(bar() as HTMLElement).getAllByRole('button').map(({ id }) => id)).toEqual([
        'context-bar-settings-menu',
        'reports-menu',
      ]);
      await userEvent.click(document.getElementById('reports-menu') as HTMLElement);
      expect(await screen.findByRole('link', { name: 'All reports' })).toHaveAttribute(
        'href',
        `/library/${libraryId}/reports`,
      );
    });
  });
});
