import { useEffect } from 'react';
import { Outlet, useMatches } from 'react-router-dom';
import {
  getActiveRoles,
  headerApp,
  LayoutOperationTypes,
  LinkMenuItem,
  mergeSiteConfig,
  providesCourseBarRolesId,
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
  authoringCourseRole,
  authoringEditorRole,
  authoringEmbedRole,
  authoringLibraryRole,
  authoringRole,
  studioHomeRole,
} from '@src/constants';
import { getApiWaffleFlagsUrl, getCourseDetailsUrl } from '@src/data/api';
import provides from '@src/provides';
import studioHomeMock from '@src/studio-home/__mocks__/studioHomeMock';
import { getStudioHomeApiUrl, getStudioHomeData } from '@src/studio-home/data/api';
import { studioHomeQueryKeys } from '@src/studio-home/data/apiHooks';
import {
  addSlotOperations,
  addTestApp,
  fireEvent,
  initializeMocks,
  renderRoutes,
  screen,
  userEvent,
  waitFor,
  within,
} from '@src/testUtils';

import courseBarApp, {
  courseBarContentMenuWidgetId,
  courseBarSettingsMenuWidgetId,
  courseBarToolsMenuWidgetId,
  courseBarWidgetId,
} from './app';
import { courseBarContentMenuSlotId } from './slots/CourseBarContentMenuSlot';
import { courseBarMenusSlotId } from './slots/CourseBarMenusSlot';
import { courseBarSettingsMenuSlotId } from './slots/CourseBarSettingsMenuSlot';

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

/** Authoring's route roles, on the same routes as in Authoring. */
const routes: RoleRouteObject[] = [{
  element: <Layout />,
  children: [{
    path: '/',
    handle: { roles: [authoringRole] },
    children: [
      { path: 'home', handle: { roles: [studioHomeRole] }, element: null },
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
      { path: 'component-picker', handle: { roles: [authoringEmbedRole] }, element: null },
    ],
  }],
}];

const courseId = 'course-v1:OrgX+CS101+2026_T1';
const courseDetails = {
  course_id: courseId,
  name: 'Introduction to Things',
  number: 'CS101',
  org: 'OrgX',
};

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];
let queryClient: ReturnType<typeof initializeMocks>['queryClient'];
let validateUserPermissionsMock: ReturnType<typeof initializeMocks>['validateUserPermissionsMock'];

beforeEach(() => {
  ({ axiosMock, queryClient, validateUserPermissionsMock } = initializeMocks());
  axiosMock.onGet(getStudioHomeApiUrl()).reply(200, { ...studioHomeMock, libraries_v2_enabled: true });
  axiosMock.onGet(getCourseDetailsUrl(courseId, 'abc123')).reply(200, courseDetails);
  axiosMock.onGet(getApiWaffleFlagsUrl(courseId)).reply(200, {});
  // The shell's header, and the shell's own widget in the bar slot (Learning's course tabs). Then Authoring's routes,
  // its `provides`, and the course bar's operations.
  addTestApp(shellApp);
  addTestApp({ slots: (headerApp.slots ?? []).filter(({ slotId }) => slotId === barSlotId) });
  addTestApp({ routes, provides });
  addTestApp(courseBarApp);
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

/** Waits for the bar to have loaded what its menus show. */
const waitForMenus = async () => {
  await findToggle('content');
  await waitFor(() => expect(queryClient.getQueryState(studioHomeQueryKeys.home())?.status).toBe('success'));
};

describe('the course bar app', () => {
  it('appends the bar under the shell\'s header on course routes but the chromeless ones, and its menus to its slot', () => {
    const operations = courseBarApp.slots as (SlotOperation & { id: string; })[];
    expect(operations.map(({ slotId, id, op }) => [slotId, id, op])).toEqual([
      ['org.openedx.frontend.slot.header.courseNavigationBar.v1', courseBarWidgetId, WidgetOperationTypes.APPEND],
      [courseBarMenusSlotId, courseBarContentMenuWidgetId, WidgetOperationTypes.APPEND],
      [courseBarMenusSlotId, courseBarSettingsMenuWidgetId, WidgetOperationTypes.APPEND],
      [courseBarMenusSlotId, courseBarToolsMenuWidgetId, WidgetOperationTypes.APPEND],
    ]);
    expect(operations[0].condition).toEqual({
      active: [authoringCourseRole],
      inactive: [authoringEditorRole, authoringEmbedRole],
    });
  });

  describe('where it shows', () => {
    it.each([
      [`/course/${courseId}`],
      [`/course/${courseId}/settings/details`],
    ])('shows on %s, under the shell\'s header', async (path) => {
      renderRoutes(routes, path);

      await findIdentity();
      const contextBar = bar() as HTMLElement;
      expect(contextBar).toHaveAttribute('data-context', 'course');
      expect(contextBar).toHaveAccessibleName('Course');
      expect(screen.getByRole('banner').compareDocumentPosition(contextBar))
        .toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });

    it.each([
      ['an editor', `/course/${courseId}/editor/html`, authoringEditorRole],
      ['an embed', '/component-picker', authoringEmbedRole],
      ['Studio home', '/home', studioHomeRole],
      ['a library', '/library/lib:org:lib1', authoringLibraryRole],
    ])('is absent on %s route', async (_name, path, role) => {
      renderRoutes(routes, path);

      // If the bar applied here, it (or its placeholder while its code loads) would show once the route's roles apply.
      await waitFor(() => expect(getActiveRoles()).toContain(role));
      expect(bar()).toBeNull();
      expect(axiosMock.history.get.map(({ url }) => url)).not.toContain(getCourseDetailsUrl(courseId, 'abc123'));
    });

    it('is absent when the course does not exist', async () => {
      axiosMock.onGet(getCourseDetailsUrl(courseId, 'abc123')).reply(404);
      renderRoutes(routes, `/course/${courseId}`);

      await waitFor(() =>
        expect(axiosMock.history.get.map(({ url }) => url))
          .toContain(getCourseDetailsUrl(courseId, 'abc123'))
      );
      await waitFor(() => expect(bar()).toBeNull());
    });
  });

  describe('the slot for bars under the shell\'s header', () => {
    const courseMetadataUrl = `http://localhost:18000/api/course_home/course_metadata/${courseId}`;
    const courseTabs = () => screen.queryByRole('navigation', { name: 'Course Navigation Bar' });

    it('holds the bar alone: the shell\'s course tabs are not on for Studio\'s routes', async () => {
      renderRoutes(routes, `/course/${courseId}`);

      await findIdentity();
      expect(screen.getByTestId('shell-header-slots').lastElementChild).toBe(bar());
      expect(courseTabs()).toBeNull();
      expect(axiosMock.history.get.map(({ url }) => url)).not.toContain(courseMetadataUrl);
    });

    it('holds the shell\'s course tabs first, where a site turns them on for course pages', async () => {
      axiosMock.onGet(courseMetadataUrl).reply(200, {
        tabs: [{ tab_id: 'courseware', title: 'Course', url: `http://localhost:2000/course/${courseId}/home` }],
      });
      addTestApp({ provides: { [providesCourseBarRolesId]: [authoringCourseRole] } });
      renderRoutes(routes, `/course/${courseId}`);

      await findIdentity();
      const tabs = await waitFor(() => {
        expect(courseTabs()).not.toBeNull();
        return courseTabs() as HTMLElement;
      });
      expect(tabs.compareDocumentPosition(bar() as HTMLElement)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });

    it('keeps the bar when a site replaces the header with its own', async () => {
      // Replacing the header slot's layout means none of the slot's widgets render, the shell's header included.
      addSlotOperations([{
        slotId: headerSlotId,
        op: LayoutOperationTypes.REPLACE,
        element: <header>A site&apos;s own header</header>,
      }]);
      renderRoutes(routes, `/course/${courseId}`);

      await findIdentity();
      const header = screen.getByRole('banner');
      expect(header).toHaveTextContent('A site\'s own header');
      expect(header.compareDocumentPosition(bar() as HTMLElement)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });
  });

  describe('the identity block', () => {
    it('shows the org, number and run, then the title, linking to the outline', async () => {
      renderRoutes(routes, `/course/${courseId}/settings/details`);

      const identity = await findIdentity();
      expect(identity).toHaveAttribute('href', `/course/${courseId}`);
      expect(within(identity).getByTestId('course-org-number')).toHaveTextContent(/^OrgX CS101 2026_T1$/);
      expect(within(identity).getByTestId('course-title')).toHaveTextContent(/^Introduction to Things$/);
    });

    it('uses the org and number the course displays, and the run from the key', async () => {
      axiosMock.onGet(getCourseDetailsUrl(courseId, 'abc123')).reply(200, {
        ...courseDetails,
        org: 'Org X',
        number: 'CS 101',
      });
      renderRoutes(routes, `/course/${courseId}`);

      expect(within(await findIdentity()).getByTestId('course-org-number')).toHaveTextContent(/^Org X CS 101 2026_T1$/);
    });

    it('carries the full title in `title`, for a title too long to show', async () => {
      const longTitle = 'A course title long enough that the bar has to cut it short with an ellipsis, '.repeat(3);
      axiosMock.onGet(getCourseDetailsUrl(courseId, 'abc123')).reply(200, { ...courseDetails, name: longTitle });
      renderRoutes(routes, `/course/${courseId}`);

      const title = within(await findIdentity()).getByTestId('course-title');
      expect(title).toHaveAttribute('title', longTitle);
      expect(title).toHaveClass('text-truncate');
    });

    it('holds its place while the course loads', async () => {
      let respond: (value: [number, object]) => void = () => {};
      axiosMock.onGet(getCourseDetailsUrl(courseId, 'abc123')).reply(() =>
        new Promise((resolve) => {
          respond = resolve;
        })
      );
      renderRoutes(routes, `/course/${courseId}`);

      const contextBar = await findBar();
      await waitFor(() => expect(within(contextBar).getByTestId('context-bar-loading')).toBeInTheDocument());
      expect(screen.queryByTestId('course-lock-up-block')).toBeNull();

      respond([200, courseDetails]);
      await findIdentity();
      expect(screen.queryByTestId('context-bar-loading')).toBeNull();
    });
  });

  describe('the menus', () => {
    it('shows Content, Settings and Tools, in order, with stable toggle IDs', async () => {
      renderRoutes(routes, `/course/${courseId}`);

      await waitForMenus();
      const toggles = within(bar() as HTMLElement).getAllByRole('button');
      expect(toggles.map(({ id }) => id)).toEqual([
        'context-bar-content-menu',
        'context-bar-settings-menu',
        'context-bar-tools-menu',
      ]);
      expect(toggles.map((element) => element.textContent)).toEqual(['Content', 'Settings', 'Tools']);
    });

    it('lists the Content menu\'s items as router links, in order', async () => {
      renderRoutes(routes, `/course/${courseId}`);

      await waitForMenus();
      const links = await openMenu('content');
      expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
        ['Outline', `/course/${courseId}`],
        ['Library Updates', `/course/${courseId}/libraries`],
        ['Course Updates', `/course/${courseId}/course_info`],
        ['Pages & Resources', `/course/${courseId}/pages-and-resources`],
        ['Files', `/course/${courseId}/assets`],
        ['Videos', `/course/${courseId}/videos`],
      ]);
      links.forEach((link) => expect(link).toHaveClass('dropdown-item'));
    });

    it('links "Export Tags" to the outline, in the client', async () => {
      const { router } = renderRoutes(routes, `/course/${courseId}/settings/details`);

      await waitForMenus();
      const links = await openMenu('tools');
      const exportTags = links.find((link) => link.textContent === 'Export Tags')!;
      expect(exportTags).toHaveAttribute('href', `/course/${courseId}#export-tags`);

      fireEvent.click(exportTags);
      expect(router.state.location).toMatchObject({ pathname: `/course/${courseId}`, hash: '#export-tags' });
      expect(router.state.historyAction).toBe('PUSH');
    });

    it('links "Roles and Permissions" to the Admin Console, in a new tab, when authz is on', async () => {
      mergeSiteConfig({ externalRoutes: [{ role: adminConsoleRole, url: 'http://admin.example.com/authz' }] });
      axiosMock.onGet(getApiWaffleFlagsUrl(courseId)).reply(200, { enable_authz_course_authoring: true });
      validateUserPermissionsMock.mockResolvedValue({ canViewCourseTeam: true });
      renderRoutes(routes, `/course/${courseId}`);

      await waitForMenus();
      const links = await openMenu('settings');
      const rolesAndPermissions = links.find((link) => link.textContent?.startsWith('Roles and Permissions'));
      expect(rolesAndPermissions).toHaveAttribute(
        'href',
        `http://admin.example.com/authz?scope=${encodeURIComponent(courseId)}`,
      );
      expect(rolesAndPermissions).toHaveAttribute('target', '_blank');
    });

    it('hides a menu that has no items for the user', async () => {
      axiosMock.onGet(getApiWaffleFlagsUrl(courseId)).reply(200, { enable_authz_course_authoring: true });
      // The user may view the course outline, and nothing else.
      validateUserPermissionsMock.mockResolvedValue({ canViewCourse: true });
      renderRoutes(routes, `/course/${courseId}`);

      await waitFor(() => expect(validateUserPermissionsMock).toHaveBeenCalled());
      expect((await openMenu('content')).map((link) => link.textContent)).toEqual(['Outline', 'Videos']);
      expect(toggle('settings')).toBeNull();
      expect(toggle('tools')).toBeNull();
    });

    it('shows an item a plugin appends to a menu', async () => {
      const PluginItem = ({ courseId: id }: { courseId: string; }) => (
        <LinkMenuItem variant="navDropdownItem" url={`/course/${id}/reports`} label="Reports" />
      );
      addSlotOperations([{
        slotId: courseBarContentMenuSlotId,
        id: 'org.example.widget.reports',
        op: WidgetOperationTypes.APPEND,
        component: PluginItem,
      }]);
      renderRoutes(routes, `/course/${courseId}`);

      await waitForMenus();
      const links = await openMenu('content');
      expect(links[links.length - 1]).toHaveTextContent('Reports');
      expect(links[links.length - 1]).toHaveAttribute('href', `/course/${courseId}/reports`);
    });

    it('shows a menu with no items of its own when a plugin adds one', async () => {
      axiosMock.onGet(getApiWaffleFlagsUrl(courseId)).reply(200, { enable_authz_course_authoring: true });
      validateUserPermissionsMock.mockResolvedValue({});
      addSlotOperations([{
        slotId: courseBarSettingsMenuSlotId,
        id: 'org.example.widget.mySettings',
        op: WidgetOperationTypes.APPEND,
        element: <LinkMenuItem variant="navDropdownItem" url="https://example.com/settings" label="My settings" />,
      }]);
      renderRoutes(routes, `/course/${courseId}`);

      await waitFor(() => expect(validateUserPermissionsMock).toHaveBeenCalled());
      expect((await openMenu('settings')).map((link) => link.textContent)).toEqual(['My settings']);
    });

    it('lets a site add a fourth menu and remove a built-in one', async () => {
      const ReportsMenu = ({ courseId: id }: { courseId: string; }) => (
        <NavDropdown id="reports-menu" title="Reports">
          <LinkMenuItem variant="navDropdownItem" url={`/course/${id}/reports`} label="All reports" />
        </NavDropdown>
      );
      addSlotOperations([
        {
          slotId: courseBarMenusSlotId,
          op: WidgetOperationTypes.REMOVE,
          relatedId: courseBarToolsMenuWidgetId,
        },
        {
          slotId: courseBarMenusSlotId,
          id: 'org.example.widget.reportsMenu',
          op: WidgetOperationTypes.APPEND,
          component: ReportsMenu,
        },
      ]);
      renderRoutes(routes, `/course/${courseId}`);

      await waitForMenus();
      await waitFor(() => expect(document.getElementById('reports-menu')).not.toBeNull());
      expect(within(bar() as HTMLElement).getAllByRole('button').map(({ id }) => id)).toEqual([
        'context-bar-content-menu',
        'context-bar-settings-menu',
        'reports-menu',
      ]);
      await userEvent.click(document.getElementById('reports-menu') as HTMLElement);
      expect(await screen.findByRole('link', { name: 'All reports' })).toHaveAttribute(
        'href',
        `/course/${courseId}/reports`,
      );
    });
  });

  describe('the Studio Home data', () => {
    beforeEach(() => {
      // Like the app: don't refetch a query that was loaded less than an hour ago.
      queryClient.setDefaultOptions({ queries: { retry: false, staleTime: 60 * 60_000 } });
    });

    const studioHomeRequests = () => axiosMock.history.get.filter((req) => req.url === getStudioHomeApiUrl());

    it('is loaded once for the menus', async () => {
      axiosMock.onGet(getStudioHomeApiUrl()).reply(200, { ...studioHomeMock, librariesV2Enabled: true });
      renderRoutes(routes, `/course/${courseId}`);

      await waitFor(() => {
        expect(queryClient.getQueryData(studioHomeQueryKeys.home())).toMatchObject({ librariesV2Enabled: true });
      });
      expect(studioHomeRequests()).toHaveLength(1);
    });

    it('is loaded again when a course is opened, even if it is cached', async () => {
      queryClient.setQueryData(studioHomeQueryKeys.home(), { ...studioHomeMock, librariesV2Enabled: false });
      axiosMock.onGet(getStudioHomeApiUrl()).reply(200, { ...studioHomeMock, librariesV2Enabled: true });
      renderRoutes(routes, `/course/${courseId}`);

      await waitFor(() => {
        expect(queryClient.getQueryData(studioHomeQueryKeys.home())).toMatchObject({ librariesV2Enabled: true });
      });
      expect(studioHomeRequests()).toHaveLength(1);
    });

    it('is tried again when a course is opened, if it failed before', async () => {
      axiosMock.onGet(getStudioHomeApiUrl()).reply(500);
      await expect(queryClient.fetchQuery({
        queryKey: studioHomeQueryKeys.home(),
        queryFn: getStudioHomeData,
      })).rejects.toThrow('Request failed with status code 500');
      axiosMock.onGet(getStudioHomeApiUrl()).reply(200, { ...studioHomeMock, librariesV2Enabled: true });
      renderRoutes(routes, `/course/${courseId}`);

      await waitFor(() => {
        expect(queryClient.getQueryData(studioHomeQueryKeys.home())).toMatchObject({ librariesV2Enabled: true });
      });
    });
  });
});
