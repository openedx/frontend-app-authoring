import { readFileSync } from 'fs';
import path from 'path';

import { useEffect } from 'react';
import {
  getSiteConfig,
  getUrlByRouteRole,
  initializeMockApp,
  IntlProvider,
  mergeAppConfig,
  resolveRouteByRole,
  RoleRouteObject,
  setActiveRouteRoles,
  setSiteConfig,
} from '@openedx/frontend-base';
import {
  act,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import {
  createMemoryRouter,
  isRouteErrorResponse,
  LoaderFunctionArgs,
  NavigationType,
  Outlet,
  RouterProvider,
  useMatches,
  useRouteError,
} from 'react-router-dom';

import { useCourseUserPermissions } from './authz/hooks';
import app from './app';
import * as constants from './constants';
import routes from './routes';
import { mockWaffleFlags } from './data/apiHooks.mock';
import { getStudioHomeApiUrl } from './studio-home/data/api';
import {
  initializeMocks,
  makeTestUser,
  renderRoutes,
  userEvent,
} from './testUtils';
import { CoursesTab, LibrariesTab, TaxonomiesTab } from './widgets/StudioHeader/StudioTabs';

// Every page is mocked: these tests are about the tree, not the pages.
jest.mock('./Main', () => ({ __esModule: true, default: jest.requireActual('react-router-dom').Outlet }));
jest.mock('./pages/CourseLayout', () => ({ __esModule: true, default: jest.requireActual('react-router-dom').Outlet }));
jest.mock('./CourseAuthoringContext', () => ({
  useCourseAuthoringContext: () => ({ courseId: jest.requireActual('react-router-dom').useParams().courseId }),
}));
jest.mock('./authz/hooks', () => ({ useCourseUserPermissions: jest.fn() }));
jest.mock('./pages/CourseOutlinePage', () => ({ __esModule: true, default: () => 'Course outline' }));
jest.mock('./pages-and-resources/PagesAndResources', () => {
  const { createElement, Fragment } = jest.requireActual('react');
  const { Outlet, useParams } = jest.requireActual('react-router-dom');
  const PagesAndResources = () =>
    createElement(
      Fragment,
      null,
      'Pages and resources',
      createElement(Outlet, {
        context: {
          isEditable: mockIsEditable(),
          redirectUrl: `/authoring/course/${useParams().courseId}/pages-and-resources`,
        },
      }),
    );
  return { __esModule: true, default: PagesAndResources };
});
jest.mock('./slots/CourseAppSettingsSlot', () => {
  const { createElement, Fragment } = jest.requireActual('react');
  return {
    ...jest.requireActual('./slots/CourseAppSettingsSlot'),
    __esModule: true,
    default: ({ courseAppId, courseId, onClose }: { courseAppId: string; courseId: string; onClose: () => void; }) =>
      createElement(
        Fragment,
        null,
        `Settings of ${courseAppId} in ${courseId}`,
        createElement('button', { type: 'button', onClick: onClose }, 'Close settings'),
      ),
  };
});
jest.mock('./custom-pages', () => ({ __esModule: true, default: () => 'Custom pages' }));
jest.mock('./textbooks', () => ({ Textbooks: () => 'Textbooks' }));
jest.mock('./editors/EditorContainer', () => ({
  __esModule: true,
  default: ({ learningContextId }: { learningContextId: string; }) => `Editor for ${learningContextId}`,
}));
jest.mock('./selectors/VideoSelectorContainer', () => ({ __esModule: true, default: () => 'Video selector' }));
jest.mock('./pages/CourseUnitPage', () => ({ __esModule: true, default: () => 'Unit' }));
jest.mock('./course-unit/SubsectionUnitRedirect', () => ({ __esModule: true, default: () => 'Subsection redirect' }));
jest.mock('./studio-home/CoursesPage', () => ({ __esModule: true, default: () => 'Courses page' }));
jest.mock('./studio-home/LibrariesPage', () => ({ __esModule: true, default: () => 'Libraries page' }));
jest.mock('./course-rerun', () => ({ __esModule: true, default: () => 'Course rerun' }));
jest.mock('./legacy-libraries-migration/LegacyLibMigrationPage', () => ({
  LegacyLibMigrationPage: () => 'Legacy library migration',
}));
jest.mock('./library-authoring/create-library', () => ({
  ...jest.requireActual('./library-authoring/create-library'),
  CreateLibrary: () => 'Create library',
}));
jest.mock('./accessibility-page', () => ({ __esModule: true, default: () => 'Accessibility' }));
jest.mock('./library-authoring/LibraryLayout', () => ({
  __esModule: true,
  default: jest.requireActual('react-router-dom').Outlet,
}));
jest.mock('./library-authoring/LibraryAuthoringPage', () => ({ __esModule: true, default: () => 'Library' }));
jest.mock('./library-authoring/collections/LibraryCollectionPage', () => ({
  __esModule: true,
  default: () => 'Library collection',
}));
jest.mock('./pages/ComponentPickerPage', () => ({
  ComponentPickerPage: () => 'Component picker',
  MultipleComponentPickerPage: () => 'Multiple component picker',
}));
jest.mock('./pages/ContentTagsDrawerPage', () => ({ ContentTagsDrawerPage: () => 'Tags drawer' }));
jest.mock('./taxonomy/TaxonomyLayout', () => {
  const { createElement, Fragment } = jest.requireActual('react');
  const { Outlet } = jest.requireActual('react-router-dom');
  return { TaxonomyLayout: () => createElement(Fragment, null, 'Taxonomy layout: ', createElement(Outlet)) };
});
jest.mock('./taxonomy/TaxonomyListPage', () => ({ TaxonomyListPage: () => 'Taxonomy list' }));
jest.mock('./taxonomy/taxonomy-detail/TaxonomyDetailPage', () => ({ __esModule: true, default: () => 'Taxonomy' }));
jest.mock('./taxonomy/competency-management/CompetencyManagementPage', () => ({
  __esModule: true,
  default: () => 'Competencies',
}));

let mockEditable = true;
const mockIsEditable = () => mockEditable;

const courseId = 'course-v1:edX+TestX+Test_Course';
const otherCourseId = 'course-v1:edX+Other+Course';

interface FlatRoute {
  route: RoleRouteObject;
  /** The full path, as `getUrlByRouteRole` builds it. */
  fullPath: string;
  /** The IDs of the route and of its ancestors, the route's own last. */
  ids: string[];
  /** The roles active on the route: its own and its ancestors'. */
  roles: string[];
}

const flatten = (list: RoleRouteObject[], parent?: FlatRoute): FlatRoute[] =>
  list.flatMap((route) => {
    const parentPath = parent?.fullPath ?? '';
    const fullPath = route.path ? `${parentPath}/${route.path}`.replace(/\/+/g, '/') : parentPath;
    const flat: FlatRoute = {
      route,
      fullPath,
      ids: [...(parent?.ids ?? []), route.id ?? '(none)'],
      roles: [...(parent?.roles ?? []), ...(route.handle?.roles ?? [])],
    };
    return [flat, ...flatten(route.children ?? [], flat)];
  });

const allRoutes = flatten(routes);
const byId = (id: string) => {
  const found = allRoutes.find(({ route }) => route.id === `org.openedx.frontend.route.authoring.${id}`);
  if (!found) {
    throw new Error(`No route ${id}`);
  }
  return found;
};
/** The routes that render a page: every route but layouts, guards and routes that only redirect. */
const pages = allRoutes.filter(({ route }) => !route.children && route.element !== null);

const callLoader = (id: string, params: Record<string, string> = {}) => {
  const { loader } = byId(id).route;
  if (typeof loader !== 'function') {
    throw new Error(`Route ${id} has no loader`);
  }
  return loader({ params, request: new Request('http://localhost/'), context: undefined } as LoaderFunctionArgs);
};

const RouteStatus = () => {
  const error = useRouteError();
  return <>{isRouteErrorResponse(error) ? `status=${error.status}` : 'not a route error response'}</>;
};

const renderPath = (initialPath: string) => {
  const router = createMemoryRouter(
    [{ errorElement: <RouteStatus />, children: routes }],
    { initialEntries: [initialPath] },
  );
  render(
    <IntlProvider locale="en" messages={{}}>
      <RouterProvider router={router} />
    </IntlProvider>,
  );
  return router;
};

describe('the route tree', () => {
  it('gives every route an ID, unique and in the Authoring namespace', () => {
    const ids = allRoutes.map(({ route }) => route.id);
    ids.forEach((id) => expect(id).toMatch(/^org\.openedx\.frontend\.route\.authoring\.[a-zA-Z.]+$/));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives every route something to render: a lazy module, a component or an element', () => {
    const rendersNothing = allRoutes
      .filter(({ route }) => route.lazy === undefined && route.Component === undefined && !('element' in route))
      .map(({ route }) => route.id);
    expect(rendersNothing).toEqual([]);
  });

  it('loads each page from a named chunk, by a relative path', () => {
    const source = readFileSync(path.join(__dirname, 'routes.tsx'), 'utf8');
    const dynamicImports = [...source.matchAll(/await import\(([^)]*)\)/g)].map(([, args]) => args.trim());
    expect(dynamicImports.length).toBeGreaterThan(30);
    dynamicImports.forEach((args) => {
      expect(args).toMatch(
        /^\/\* webpackChunkName: "authoring-(main|course|home|outline|unit|editors|library|settings|pages-resources|files|tools|taxonomy|embed)" \*\/ '\.\/[^']+'$/,
      );
    });
  });

  it('has the paths, and the param names, that legacy Studio, the LMS and the Playwright suite build URLs from', () => {
    expect(pages.map(({ fullPath, route }) => (route.index ? `${fullPath} (index)` : fullPath))).toEqual([
      '/authoring/home',
      '/authoring/libraries',
      '/authoring/course_rerun/:courseId',
      '/authoring/libraries-v1/migrate',
      '/authoring/library/create',
      '/authoring/library/:libraryId/:selectedItemId?',
      '/authoring/library/:libraryId/components/:selectedItemId?',
      '/authoring/library/:libraryId/collections/:selectedItemId?',
      '/authoring/library/:libraryId/units/:selectedItemId?',
      '/authoring/library/:libraryId/sections/:selectedItemId?',
      '/authoring/library/:libraryId/subsections/:selectedItemId?',
      '/authoring/library/:libraryId/collection/:collectionId/:selectedItemId?',
      '/authoring/library/:libraryId/section/:containerId/:selectedItemId?/:index?',
      '/authoring/library/:libraryId/subsection/:containerId/:selectedItemId?/:index?',
      '/authoring/library/:libraryId/unit/:containerId/:selectedItemId?/:index?',
      '/authoring/library/:libraryId/backup',
      '/authoring/library/:libraryId/import',
      '/authoring/library/:libraryId/import/courses',
      '/authoring/library/:libraryId/import/:courseId/:migrationTaskId',
      '/authoring/component-picker',
      '/authoring/component-picker/multiple',
      '/authoring/legacy/preview-changes/:usageKey',
      '/authoring/tagging/components/widget/:contentId',
      '/authoring/course/:courseId (index)',
      '/authoring/course/:courseId/course_info',
      '/authoring/course/:courseId/libraries',
      '/authoring/course/:courseId/assets',
      '/authoring/course/:courseId/videos',
      '/authoring/course/:courseId/pages-and-resources/:appId/settings',
      '/authoring/course/:courseId/custom-pages/*',
      '/authoring/course/:courseId/textbooks',
      '/authoring/course/:courseId/subsection/:subsectionId',
      '/authoring/course/:courseId/container/:blockId/:sequenceId',
      '/authoring/course/:courseId/container/:blockId',
      '/authoring/course/:courseId/editor/:blockType/:blockId?',
      '/authoring/course/:courseId/editor/course-videos/:blockId',
      '/authoring/course/:courseId/settings/details',
      '/authoring/course/:courseId/settings/grading',
      '/authoring/course/:courseId/course_team',
      '/authoring/course/:courseId/group_configurations',
      '/authoring/course/:courseId/settings/advanced',
      '/authoring/course/:courseId/import',
      '/authoring/course/:courseId/export',
      '/authoring/course/:courseId/optimizer',
      '/authoring/course/:courseId/checklists',
      '/authoring/course/:courseId/certificates',
      '/authoring/accessibility',
      '/authoring/taxonomies (index)',
      '/authoring/taxonomy/:taxonomyId (index)',
      '/authoring/taxonomy/:taxonomyId/competencies',
    ]);
  });

  it('puts the pages that share the Pages & Resources permissions, and only them, under its access guard', () => {
    const guard = byId('course.pagesAndResourcesAccess');
    expect(guard.route.path).toBeUndefined();
    expect(guard.route.children?.map(({ path: childPath }) => childPath)).toEqual([
      'pages-and-resources',
      'custom-pages/*',
      'textbooks',
    ]);
    expect(byId('course.editor').ids).not.toContain(guard.route.id);
  });

  it('puts the Pages & Resources settings panels under the guard that sends read-only users back', () => {
    ['discussion', 'discussionConfigure', 'appSettings'].forEach((name) => {
      expect(byId(`course.pagesAndResources.${name}`).ids).toContain(
        'org.openedx.frontend.route.authoring.course.pagesAndResources.editable',
      );
    });
  });

  it('declares the editor role on the full-page editors, and the embed role on the pages legacy Studio embeds', () => {
    const withRole = (role: string) =>
      pages.filter(({ roles }) => roles.includes(role)).map(({ fullPath }) => fullPath);
    expect(withRole(constants.authoringEditorRole)).toEqual([
      '/authoring/course/:courseId/editor/:blockType/:blockId?',
      '/authoring/course/:courseId/editor/course-videos/:blockId',
    ]);
    expect(withRole(constants.authoringEmbedRole)).toEqual([
      '/authoring/component-picker',
      '/authoring/component-picker/multiple',
      '/authoring/legacy/preview-changes/:usageKey',
      '/authoring/tagging/components/widget/:contentId',
    ]);
  });

  it('declares the authoring role on every page, through the root route', () => {
    pages.forEach(({ roles }) => expect(roles).toContain(constants.authoringRole));
  });

  it('puts the pages that have no course or library of their own in the section their Studio tab stands for', () => {
    const sectionRoles = [
      constants.studioHomeRole,
      constants.studioLibrariesRole,
      constants.studioTaxonomiesRole,
      constants.authoringCourseRole,
      constants.authoringLibraryRole,
      constants.authoringTaxonomyRole,
    ];
    const sectionOf = (id: string) => byId(id).roles.filter((role) => sectionRoles.includes(role));
    expect(sectionOf('home')).toEqual([constants.studioHomeRole]);
    expect(sectionOf('courseRerun')).toEqual([constants.studioHomeRole]);
    expect(sectionOf('libraries')).toEqual([constants.studioLibrariesRole]);
    expect(sectionOf('libraryCreate')).toEqual([constants.studioLibrariesRole]);
    expect(sectionOf('libraryMigration')).toEqual([constants.studioLibrariesRole]);
    // Studio's accessibility policy belongs to no section.
    expect(sectionOf('accessibility')).toEqual([]);
  });
});

/**
 * Puts the real app, with its route tree mounted at `/authoring`, in the site config in place of the test site's
 * Authoring entry (whose root is `/`). Call it in a `beforeEach`, because the harness puts the test site config back
 * before every test.
 */
const useRealApp = () => {
  setSiteConfig({ ...getSiteConfig(), apps: [app] });
};

describe('role resolution', () => {
  // The roles of other apps that Authoring links to.
  const otherAppsRoles = [
    'adminConsoleRole',
    'learningCourseRole',
  ];
  const expectedPaths: Record<string, string> = {
    authoringRole: '/authoring',
    studioHomeRole: '/authoring/home',
    studioLibrariesRole: '/authoring/libraries',
    studioTaxonomiesRole: '/authoring/taxonomies',
    authoringCourseRole: '/authoring/course/:courseId',
    authoringLibraryRole: '/authoring/library/:libraryId',
    authoringTaxonomyRole: '/authoring/taxonomy/:taxonomyId',
    authoringEditorRole: '/authoring/course/:courseId/editor/:blockType/:blockId?',
    authoringEmbedRole: '/authoring/component-picker',
  };

  beforeEach(useRealApp);

  it('knows where each of the Authoring roles in src/constants.ts resolves to', () => {
    const authoringRoleNames = Object.keys(constants)
      .filter((name) => name.endsWith('Role') && !otherAppsRoles.includes(name));
    expect(Object.keys(expectedPaths).sort()).toEqual(authoringRoleNames.sort());
  });

  it.each(Object.entries(expectedPaths))('resolves %s to %s', (name, expectedPath) => {
    expect(getUrlByRouteRole(constants[name])).toBe(expectedPath);
  });

  it('gives Studio home a role of its own', () => {
    expect(getUrlByRouteRole('org.openedx.frontend.role.studioHome')).toBe('/authoring/home');
  });

  it('keeps the role the Admin Console links back to Studio home by', () => {
    expect(getUrlByRouteRole('org.openedx.frontend.role.courseAuthoring')).toBe('/authoring/home');
  });

  it('fills in the params of a page linked to by role', () => {
    expect(resolveRouteByRole(constants.authoringCourseRole, { courseId })).toEqual({
      url: `/authoring/course/${courseId}`,
      isInternal: true,
    });
  });
});

describe('loaders', () => {
  const flaggedRoutes: [string, string][] = [
    ['accessibility', 'ENABLE_ACCESSIBILITY_PAGE'],
    ['taxonomies', 'ENABLE_TAGGING_TAXONOMY_PAGES'],
    ['taxonomyLayout', 'ENABLE_TAGGING_TAXONOMY_PAGES'],
    ['taggingWidget', 'ENABLE_TAGGING_TAXONOMY_PAGES'],
    ['course.videos', 'ENABLE_VIDEO_UPLOAD_PAGE_LINK_IN_CONTENT_DROPDOWN'],
    ['course.certificates', 'ENABLE_CERTIFICATE_PAGE'],
  ];
  // The real tree, mounted at `/authoring`, whatever root the test site gives Authoring.
  beforeEach(useRealApp);

  it.each(flaggedRoutes)('makes %s not found while %s is off', async (id, flag) => {
    mergeAppConfig(constants.appId, { [flag]: false });
    let thrown: unknown;
    try {
      await callLoader(id);
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(Response);
    expect((thrown as Response).status).toBe(404);
  });

  it.each(flaggedRoutes)('lets %s through while %s is on', async (id, flag) => {
    mergeAppConfig(constants.appId, { [flag]: true });
    expect(await callLoader(id)).toBeNull();
  });

  it.each(flaggedRoutes)('does not check %s again on every change of the search params', (id) => {
    expect(byId(id).route.shouldRevalidate?.({} as never)).toBe(false);
  });

  it('sends the legacy proctored exam settings page to Pages & Resources', async () => {
    const response = await callLoader('course.proctoredExamSettings', { courseId }) as Response;
    expect(response.status).toBe(302);
    expect(response.headers.get('Location')).toBe(`/authoring/course/${courseId}/pages-and-resources`);
  });

  it('has no page at the root', () => {
    expect(() => callLoader('root')).toThrow(Response);
  });
});

describe('rendering the tree', () => {
  const allowAll = { isLoading: false, canViewPagesAndResources: true, canManagePagesAndResources: true };
  let warn: jest.SpyInstance;

  beforeEach(() => {
    warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    // Only React Router's own notices are allowed. One is about its v7 future flags, which the shell's router does not
    // opt into either. The other, in the not-found tests, is about a path no route matches.
    warn.mock.calls.forEach(([message]) => {
      expect(String(message)).toMatch(/React Router Future Flag Warning|No routes matched location/);
    });
    warn.mockRestore();
  });

  beforeEach(() => {
    initializeMockApp({ authenticatedUser: makeTestUser({ administrator: true }) });
    // The real tree, mounted at `/authoring`, whatever root the test site gives Authoring. This must come after
    // `initializeMockApp()`, which merges the test site's apps back in.
    useRealApp();
    mockEditable = true;
    jest.mocked(useCourseUserPermissions).mockReturnValue(allowAll as never);
  });

  it('renders Pages & Resources', async () => {
    renderPath(`/authoring/course/${courseId}/pages-and-resources`);
    expect(await screen.findByText('Pages and resources')).toBeInTheDocument();
  });

  it('renders a course app settings panel over Pages & Resources, closing back to it', async () => {
    const router = renderPath(`/authoring/course/${courseId}/pages-and-resources/calculator/settings`);
    expect(await screen.findByText(`Settings of calculator in ${courseId}`, { exact: false })).toBeInTheDocument();
    expect(screen.getByText('Pages and resources', { exact: false })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Close settings' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/authoring/course/${courseId}/pages-and-resources`);
    });
    expect(screen.queryByText(`Settings of calculator in ${courseId}`, { exact: false })).not.toBeInTheDocument();
  });

  it('sends a read-only user from a settings panel back to Pages & Resources', async () => {
    mockEditable = false;
    const router = renderPath(`/authoring/course/${courseId}/pages-and-resources/discussion`);
    expect(await screen.findByText('Pages and resources')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/authoring/course/${courseId}/pages-and-resources`);
    expect(screen.queryByText('Settings of discussion', { exact: false })).not.toBeInTheDocument();
  });

  it('renders Pages & Resources alone at any other path under it', async () => {
    renderPath(`/authoring/course/${courseId}/pages-and-resources/some/other/path`);
    expect(await screen.findByText('Pages and resources')).toBeInTheDocument();
  });

  it('renders the block editor for the course', async () => {
    renderPath(`/authoring/course/${courseId}/editor/video/block-id`);
    expect(await screen.findByText(`Editor for ${courseId}`)).toBeInTheDocument();
    expect(screen.queryByText('Pages and resources')).not.toBeInTheDocument();
  });

  it('renders the video selector', async () => {
    renderPath(`/authoring/course/${courseId}/editor/course-videos/block-id`);
    expect(await screen.findByText('Video selector')).toBeInTheDocument();
  });

  it('renders the course outline at the course itself', async () => {
    renderPath(`/authoring/course/${courseId}`);
    expect(await screen.findByText('Course outline')).toBeInTheDocument();
  });

  it('sends the legacy proctored exam settings page to Pages & Resources, in place of it in the history', async () => {
    const router = renderPath(`/authoring/course/${courseId}/proctored-exam-settings`);
    expect(await screen.findByText('Pages and resources')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/authoring/course/${courseId}/pages-and-resources`);
    // If the redirect were pushed, Back would return to it.
    expect(router.state.historyAction).toBe(NavigationType.Replace);
  });

  it.each([
    ['discussion', 'discussion/settings'],
    ['discussion/configure/piazza', 'discussion/settings?provider=piazza'],
  ])('sends the discussions settings\' old address %s to %s, in place of it in the history', async (from, to) => {
    const router = renderPath(`/authoring/course/${courseId}/pages-and-resources/${from}`);
    expect(await screen.findByText(`Settings of discussion in ${courseId}`, { exact: false })).toBeInTheDocument();
    const { pathname, search } = router.state.location;
    expect(`${pathname}${search}`).toBe(`/authoring/course/${courseId}/pages-and-resources/${to}`);
    expect(router.state.historyAction).toBe(NavigationType.Replace);
  });

  it.each([
    ['/authoring/home', 'Courses page'],
    ['/authoring/libraries', 'Libraries page'],
    ['/authoring/library/lib:Axim:lib1', 'Library'],
    ['/authoring/library/lib:Axim:lib1/components', 'Library'],
    ['/authoring/library/lib:Axim:lib1/collection/col1', 'Library collection'],
    ['/authoring/component-picker', 'Component picker'],
    ['/authoring/component-picker/multiple', 'Multiple component picker'],
    ['/authoring/taxonomies', 'Taxonomy layout: Taxonomy list'],
    ['/authoring/taxonomy/1', 'Taxonomy layout: Taxonomy'],
    ['/authoring/taxonomy/1/competencies', 'Taxonomy layout: Competencies'],
  ])('renders %s', async (initialPath, text) => {
    renderPath(initialPath);
    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  it.each([
    '/authoring',
    '/authoring/no-such-page',
    `/authoring/course/${courseId}/no-such-page`,
  ])('shows the shell its not-found page at %s', async (initialPath) => {
    renderPath(initialPath);
    expect(await screen.findByText('status=404')).toBeInTheDocument();
  });

  describe('Pages & Resources access guard', () => {
    const guardedPages = [
      ['pages-and-resources', 'Pages and resources'],
      ['pages-and-resources/calculator/settings', 'Pages and resources'],
      ['custom-pages', 'Custom pages'],
      ['textbooks', 'Textbooks'],
    ];
    const deniedText = /You are not authorized to view this page/;

    it.each(guardedPages)('denies %s without Pages & Resources permissions', async (page, text) => {
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        canViewPagesAndResources: false,
        canManagePagesAndResources: false,
      } as never);
      renderPath(`/authoring/course/${courseId}/${page}`);
      expect(await screen.findByText(deniedText)).toBeInTheDocument();
      expect(screen.queryByText(text, { exact: false })).not.toBeInTheDocument();
    });

    it.each(guardedPages)('renders %s for view-only users', async (page, text) => {
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        canViewPagesAndResources: true,
        canManagePagesAndResources: false,
      } as never);
      renderPath(`/authoring/course/${courseId}/${page}`);
      expect(await screen.findByText(text, { exact: false })).toBeInTheDocument();
    });

    it.each(guardedPages)('withholds %s while permissions are loading', async (page, text) => {
      jest.mocked(useCourseUserPermissions).mockReturnValue({ isLoading: true } as never);
      const router = renderPath(`/authoring/course/${courseId}/${page}`);
      // Once the lazy modules are in, the guard renders nothing.
      await waitFor(() => expect(router.state.initialized).toBe(true));
      expect(router.state.location.pathname).toBe(`/authoring/course/${courseId}/${page}`);
      expect(router.state.errors).toBeNull();
      expect(screen.queryByText(text, { exact: false })).not.toBeInTheDocument();
      expect(screen.queryByText(deniedText)).not.toBeInTheDocument();
    });

    it('uses the destination course permissions when switching courses', async () => {
      jest.mocked(useCourseUserPermissions).mockImplementation((id) =>
        ({
          isLoading: false,
          canViewPagesAndResources: id === courseId,
          canManagePagesAndResources: id === courseId,
        }) as never
      );
      const router = renderPath(`/authoring/course/${courseId}/custom-pages`);
      expect(await screen.findByText('Custom pages')).toBeInTheDocument();

      await act(async () => {
        await router.navigate(`/authoring/course/${otherCourseId}/custom-pages`);
      });
      expect(await screen.findByText(deniedText)).toBeInTheDocument();
      expect(screen.queryByText('Custom pages')).not.toBeInTheDocument();
    });

    it('does not guard the editor', async () => {
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        canViewPagesAndResources: false,
        canManagePagesAndResources: false,
      } as never);
      renderPath(`/authoring/course/${courseId}/editor/video/block-id`);
      expect(await screen.findByText(`Editor for ${courseId}`)).toBeInTheDocument();
      expect(screen.queryByText(deniedText)).not.toBeInTheDocument();
    });
  });
});

describe('Pages & Resources access guard, with the real permission check', () => {
  const guardedPages = [
    ['pages-and-resources', 'Pages and resources'],
    ['pages-and-resources/calculator/settings', 'Pages and resources'],
    ['custom-pages', 'Custom pages'],
    ['textbooks', 'Textbooks'],
  ];
  const deniedText = /You are not authorized to view this page/;
  let validateUserPermissionsMock: ReturnType<typeof initializeMocks>['validateUserPermissionsMock'];

  beforeEach(() => {
    ({ validateUserPermissionsMock } = initializeMocks());
    // The real tree, mounted at `/authoring`, and the real hook: only the authz API is mocked.
    useRealApp();
    jest.mocked(useCourseUserPermissions).mockImplementation(
      jest.requireActual('./authz/hooks').useCourseUserPermissions,
    );
    mockEditable = true;
  });

  const renderPage = (page: string) => renderRoutes(routes, `/authoring/course/${courseId}/${page}`);

  describe('with AuthZ on', () => {
    beforeEach(() => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
    });

    it.each(guardedPages)('fails closed on %s when permission validation fails', async (page, text) => {
      validateUserPermissionsMock.mockRejectedValue(new Error('Permission validation failed'));
      renderPage(page);

      expect(await screen.findByText(deniedText)).toBeInTheDocument();
      expect(screen.queryByText(text, { exact: false })).not.toBeInTheDocument();
    });

    it.each(guardedPages)('fails closed on %s when permissions are missing', async (page, text) => {
      validateUserPermissionsMock.mockResolvedValue({});
      renderPage(page);

      expect(await screen.findByText(deniedText)).toBeInTheDocument();
      expect(screen.queryByText(text, { exact: false })).not.toBeInTheDocument();
    });

    it.each(guardedPages)('renders %s for managers', async (page, text) => {
      validateUserPermissionsMock.mockResolvedValue({
        canViewPagesAndResources: true,
        canManagePagesAndResources: true,
      });
      renderPage(page);

      expect(await screen.findByText(text, { exact: false })).toBeInTheDocument();
      expect(screen.queryByText(deniedText)).not.toBeInTheDocument();
    });
  });

  it.each(guardedPages)('keeps the access to %s it had with AuthZ off, without asking the API', async (page, text) => {
    mockWaffleFlags({ enableAuthzCourseAuthoring: false });
    renderPage(page);

    expect(await screen.findByText(text, { exact: false })).toBeInTheDocument();
    expect(validateUserPermissionsMock).not.toHaveBeenCalled();
  });
});

describe('the Studio tab current on each page', () => {
  /**
   * The header's Courses, Libraries and Taxonomies tabs, above the page. Like the shell, it publishes the matched
   * routes' roles on every page, and the tabs decide which one is current from those roles.
   */
  const TabsLayout = () => {
    const matches = useMatches();
    useEffect(() => {
      setActiveRouteRoles(matches.flatMap((match) => (match.handle as { roles?: string[]; } | undefined)?.roles ?? []));
    }, [matches]);

    return (
      <>
        <nav>
          <CoursesTab />
          <LibrariesTab />
          <TaxonomiesTab />
        </nav>
        <Outlet />
      </>
    );
  };

  beforeEach(() => {
    const { axiosMock } = initializeMocks();
    axiosMock.onGet(getStudioHomeApiUrl()).reply(200, { libraries_v2_enabled: true });
    // The real tree, mounted at `/authoring`.
    useRealApp();
    mergeAppConfig(constants.appId, { ENABLE_TAGGING_TAXONOMY_PAGES: true, ENABLE_ACCESSIBILITY_PAGE: true });
  });

  afterEach(() => {
    act(() => setActiveRouteRoles([]));
  });

  it.each([
    ['/authoring/home', 'Courses page', 'courses'],
    [`/authoring/course_rerun/${courseId}`, 'Course rerun', 'courses'],
    ['/authoring/libraries', 'Libraries page', 'libraries'],
    ['/authoring/library/create', 'Create library', 'libraries'],
    ['/authoring/libraries-v1/migrate', 'Legacy library migration', 'libraries'],
    ['/authoring/taxonomies', 'Taxonomy list', 'taxonomies'],
    ['/authoring/accessibility', 'Accessibility', null],
  ])('at %s (%s), the current tab is %s', async (initialPath, text, current) => {
    renderRoutes([{ element: <TabsLayout />, children: routes }], initialPath);
    expect(await screen.findByText(text, { exact: false })).toBeInTheDocument();
    const tabs = ['courses', 'libraries', 'taxonomies'];
    // Every tab is shown, the Libraries one once the Studio Home data is in.
    await waitFor(() => tabs.forEach((name) => expect(document.getElementById(`studio-tab-${name}`)).not.toBeNull()));
    const currentTabs = () =>
      tabs.filter(
        (name) => document.getElementById(`studio-tab-${name}`)?.getAttribute('aria-current') === 'page',
      );
    await waitFor(() => expect(currentTabs()).toEqual(current ? [current] : []));
  });
});
