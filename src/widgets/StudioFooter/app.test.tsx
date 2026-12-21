import { useEffect } from 'react';
import { Outlet, useMatches } from 'react-router-dom';
import {
  type App,
  footerApp,
  LayoutOperationTypes,
  mergeAppConfig,
  type RoleRouteObject,
  setActiveRouteRoles,
  shellApp,
  Slot,
  type SlotOperation,
  WidgetOperationTypes,
} from '@openedx/frontend-base';

import { appId, authoringCourseRole, authoringEditorRole, authoringRole, studioHomeRole } from '@src/constants';
import provides, { isStudioRoute } from '@src/provides';
import {
  act,
  addTestApp,
  fireEvent,
  initializeMocks,
  renderRoutes,
  screen,
  waitFor,
} from '@src/testUtils';

import studioFooterApp, {
  studioFooterAccessibilityWidgetId,
  studioFooterHelpContactWidgetId,
  studioFooterHelpDemoCourseWidgetId,
  studioFooterHelpDocsWidgetId,
  studioFooterLmsWidgetId,
} from './app';
import { demoCourseUrl, educatorsDocsUrl } from './StudioFooterLinks';

/** Another app's role. Its route shows the Studio chrome only if that app lists it under the Studio roles key. */
const otherAppRole = 'org.example.role.other';

const revealPanelSlotId = 'org.openedx.frontend.slot.footer.desktopTop.v1';
const firstLinkColumnSlotId = 'org.openedx.frontend.slot.footer.desktopCenterLink1.v1';

/** Sets the active route roles from the matched routes, as the shell does. */
const useRouteRoles = () => {
  const matches = useMatches();
  useEffect(() => {
    setActiveRouteRoles(matches.flatMap((match) => (match.handle as { roles?: string[]; } | undefined)?.roles ?? []));
  }, [matches]);
};

/** The page, then the shell's footer, as the shell's layout renders them. */
const Layout = () => {
  useRouteRoles();
  return (
    <>
      <Outlet />
      <Slot id="org.openedx.frontend.slot.footer.main.v1" />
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
        { path: 'home', handle: { roles: [studioHomeRole] }, element: <h1>Studio home</h1> },
        {
          path: 'course/:courseId',
          handle: { roles: [authoringCourseRole] },
          children: [
            { index: true, element: null },
            { path: 'editor/:blockType', handle: { roles: [authoringEditorRole] }, element: <h1>Editor</h1> },
          ],
        },
        { path: 'accessibility', element: <h1>Accessibility page</h1> },
      ],
    },
    { path: '/other', handle: { roles: [otherAppRole] }, element: <h1>Other app</h1> },
  ],
}];

const courseId = 'course-v1:org+101+run';

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];

beforeEach(() => {
  ({ axiosMock } = initializeMocks());
  // The shell's footer, then Authoring's routes and `provides`. `renderFooter()` adds the Studio footer's operations.
  addTestApp(shellApp);
  addTestApp(footerApp);
  addTestApp({ routes, provides });
});

afterEach(() => {
  setActiveRouteRoles([]);
});

/**
 * Adds the apps in `before`, such as a site's own, then the Studio footer's operations, and renders the routes at
 * `path`. The order matters because the last layout options operation declared wins.
 */
const renderFooter = (path: string, { before = [] }: { before?: Omit<App, 'appId'>[]; } = {}) => {
  before.forEach((app) => addTestApp(app));
  addTestApp(studioFooterApp);
  return renderRoutes(routes, path);
};

/** Navigates the router, as following a link does. */
const navigate = async (router: ReturnType<typeof renderRoutes>['router'], path: string) => {
  await act(async () => {
    await router.navigate(path);
  });
};

const footer = () => screen.getByRole('contentinfo');
const helpToggle = () => screen.queryByTestId('helpToggleButton');
const findHelpToggle = () => screen.findByTestId('helpToggleButton');
const byId = (id: string) => document.getElementById(id);
const findById = (id: string) =>
  waitFor(() => {
    const element = byId(id);
    expect(element).not.toBeNull();
    return element as HTMLElement;
  });

/** Opens the help panel, and waits for its first link. */
const openHelpPanel = async () => {
  fireEvent.click(await findHelpToggle());
  return findById('studio-footer-help-docs');
};

/** The help panel's links, by `id`, as label and destination. */
const helpPanelLinks = () => (
  ['studio-footer-help-docs', 'studio-footer-help-demo-course', 'studio-footer-help-contact']
    .map(byId)
    .filter((link) => link !== null)
    .map((link) => [link.textContent, link.getAttribute('href')])
);

describe('the Studio footer app', () => {
  it('declares a label for the help panel and an operation per link, each conditioned on the Studio chrome', () => {
    const operations = studioFooterApp.slots as (SlotOperation & { id?: string; })[];
    expect(operations.map(({ slotId, id, op }) => [slotId, id, op])).toEqual([
      [revealPanelSlotId, undefined, LayoutOperationTypes.OPTIONS],
      [revealPanelSlotId, studioFooterHelpDocsWidgetId, WidgetOperationTypes.APPEND],
      [revealPanelSlotId, studioFooterHelpDemoCourseWidgetId, WidgetOperationTypes.APPEND],
      [revealPanelSlotId, studioFooterHelpContactWidgetId, WidgetOperationTypes.APPEND],
      [firstLinkColumnSlotId, studioFooterAccessibilityWidgetId, WidgetOperationTypes.APPEND],
      [firstLinkColumnSlotId, studioFooterLmsWidgetId, WidgetOperationTypes.APPEND],
    ]);
    operations.slice(0, 3).forEach(({ condition }) => expect(condition).toEqual({ callback: isStudioRoute }));
    // The other operations add a config check to that condition (see each link's tests below).
    operations.slice(3).forEach(({ condition }) => expect(condition?.callback).toEqual(expect.any(Function)));
  });

  describe('on an Authoring route', () => {
    it('shows the help panel\'s button, which reveals the help links', async () => {
      renderFooter('/home');

      const toggle = await findHelpToggle();
      expect(footer()).toContainElement(toggle);
      expect(toggle).toHaveTextContent('Looking for help with Studio?');
      expect(byId('studio-footer-help-docs')).toBeNull();

      await openHelpPanel();
      expect(helpPanelLinks()).toEqual([
        ['Open edX Educators Docs', educatorsDocsUrl],
        ['Open edX Demo Course', demoCourseUrl],
        ['Contact us', 'mailto:support@example.com'],
      ]);
      // Small buttons that open in the same tab.
      ['studio-footer-help-docs', 'studio-footer-help-demo-course', 'studio-footer-help-contact'].forEach((id) => {
        expect(byId(id)).toHaveClass('btn', 'btn-sm');
        expect(byId(id)).not.toHaveAttribute('target', '_blank');
      });
    });

    it('has no "Contact us" link when SUPPORT_EMAIL is not set', async () => {
      mergeAppConfig(appId, { SUPPORT_EMAIL: null });
      renderFooter('/home');

      await openHelpPanel();
      expect(helpPanelLinks().map(([label]) => label)).toEqual(['Open edX Educators Docs', 'Open edX Demo Course']);
    });

    it('links to the LMS in the footer\'s first link column, with no label of its own', async () => {
      renderFooter('/home');

      const lms = await findById('studio-footer-lms');
      expect(footer()).toContainElement(lms);
      expect(lms).toHaveTextContent('LMS');
      expect(lms).toHaveAttribute('href', 'http://localhost:18000');
      expect(lms).not.toHaveAttribute('target', '_blank');
      // Alone in the column: no label above it, and no accessibility link by default.
      expect(lms.parentElement).toHaveTextContent(/^LMS$/);
      expect(byId('studio-footer-accessibility')).toBeNull();
    });

    it('links to the accessibility page, in the client, when it is enabled', async () => {
      mergeAppConfig(appId, { ENABLE_ACCESSIBILITY_PAGE: true });
      const { router } = renderFooter('/home');

      const link = await findById('studio-footer-accessibility');
      expect(link).toHaveTextContent('Accessibility Accommodation Request');
      expect(link).toHaveAttribute('href', '/accessibility');
      // Comes before the LMS link.
      expect(link.compareDocumentPosition(await findById('studio-footer-lms'))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);

      fireEvent.click(link);
      expect(await screen.findByRole('heading', { name: 'Accessibility page' })).toBeVisible();
      expect(router.state.location.pathname).toBe('/accessibility');
    });

    it('asks Studio for nothing', async () => {
      mergeAppConfig(appId, { ENABLE_ACCESSIBILITY_PAGE: true });
      renderFooter('/home');

      await openHelpPanel();
      await findById('studio-footer-accessibility');
      await findById('studio-footer-lms');
      expect(axiosMock.history.get).toEqual([]);
    });
  });

  describe('on another app\'s route', () => {
    it('leaves the shell\'s footer as it is: no help panel button, no links', async () => {
      mergeAppConfig(appId, { ENABLE_ACCESSIBILITY_PAGE: true });
      const { router } = renderFooter('/home');
      await findHelpToggle();
      await findById('studio-footer-lms');
      await findById('studio-footer-accessibility');

      await navigate(router, '/other');

      expect(await screen.findByRole('heading', { name: 'Other app' })).toBeVisible();
      await waitFor(() => expect(helpToggle()).toBeNull());
      expect(byId('studio-footer-lms')).toBeNull();
      expect(byId('studio-footer-accessibility')).toBeNull();
      expect(footer()).toBeVisible();
    });

    it('leaves the help panel\'s label to the site', async () => {
      // A site's own link in the panel, with its own label, declared before Authoring's.
      const site = {
        slots: [
          { slotId: revealPanelSlotId, op: LayoutOperationTypes.OPTIONS, options: { label: 'Site links' } },
          {
            slotId: revealPanelSlotId,
            id: 'org.example.widget.siteLink',
            op: WidgetOperationTypes.APPEND,
            element: <a href="https://example.com">Site link</a>,
          },
        ] satisfies SlotOperation[],
      };
      const { router } = renderFooter('/home', { before: [site] });
      expect(await findHelpToggle()).toHaveTextContent('Looking for help with Studio?');

      await navigate(router, '/other');

      await waitFor(() => expect(helpToggle()).toHaveTextContent('Site links'));
      fireEvent.click(helpToggle() as HTMLElement);
      expect(await screen.findByRole('link', { name: 'Site link' })).toBeVisible();
      expect(byId('studio-footer-help-docs')).toBeNull();
    });

    it('shows the help panel and links when that app lists its route role under the Studio roles key', async () => {
      // The key is spelled out, as another app would do it without importing from Authoring.
      addTestApp({ provides: { 'org.openedx.frontend.provides.authoring.studioRoles.v1': [otherAppRole] } });
      renderFooter('/other');

      expect(await findHelpToggle()).toHaveTextContent('Looking for help with Studio?');
      await openHelpPanel();
      expect(helpPanelLinks()).toHaveLength(3);
      expect(await findById('studio-footer-lms')).toHaveAttribute('href', 'http://localhost:18000');
    });
  });

  describe('on a chromeless Authoring route', () => {
    it('shows no footer at all', async () => {
      const { router } = renderFooter('/home');
      await findHelpToggle();
      await findById('studio-footer-lms');

      await navigate(router, `/course/${courseId}/editor/html`);

      expect(await screen.findByRole('heading', { name: 'Editor' })).toBeVisible();
      await waitFor(() => expect(screen.queryByRole('contentinfo')).toBeNull());
      expect(helpToggle()).toBeNull();
      expect(byId('studio-footer-lms')).toBeNull();
    });
  });

  it('lets a site remove one link by its widget ID', async () => {
    // Render once first, so the lazy widgets are already loaded and would show right away below if not removed.
    const { unmount } = renderFooter('/home');
    await openHelpPanel();
    await findById('studio-footer-help-demo-course');
    await findById('studio-footer-lms');
    unmount();

    addTestApp({
      slots: [
        { slotId: revealPanelSlotId, op: WidgetOperationTypes.REMOVE, relatedId: studioFooterHelpDemoCourseWidgetId },
        { slotId: firstLinkColumnSlotId, op: WidgetOperationTypes.REMOVE, relatedId: studioFooterLmsWidgetId },
      ],
    });
    renderRoutes(routes, '/home');

    await openHelpPanel();
    expect(helpPanelLinks().map(([label]) => label)).toEqual(['Open edX Educators Docs', 'Contact us']);
    expect(byId('studio-footer-lms')).toBeNull();
  });
});
