import { Helmet } from 'react-helmet';
import {
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import {
  act,
  screen,
  waitFor,
  initializeMocks,
  render,
  renderRoutes,
  userEvent,
  addSlotOperations,
  addTestApp,
  defaultUser,
  within,
} from '@src/testUtils';

import { getSiteConfig, mergeSiteConfig, WidgetOperationTypes } from '@openedx/frontend-base';

import { learningCourseRole } from '@src/constants';

import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import { additionalCoursePluginSlotId } from '@src/slots/AdditionalCoursePluginSlot';
import { getCourseAdvancedSettingsApiUrl, getCourseAppsApiUrl, getCourseDetailsUrl } from '@src/data/api';
import { mockWaffleFlags } from '@src/data/apiHooks.mock';
import { useCourseUserPermissions } from '@src/authz/hooks';
import { pagesAndResourcesRoutes } from '@src/routes';
import { addCourseAppSettingsApps } from '@src/slots/CourseAppSettingsSlot/testUtils';
// The settings forms these tests open. Their apps load them lazily, so import them up front to render without waiting.
import '@src/widgets/CalculatorCourseApp/settings/Settings';
import '@src/widgets/DiscussionsCourseApp/settings/DiscussionsSettings';
import '@src/widgets/OraCourseApp/settings/Settings';
import '@src/widgets/WikiCourseApp/settings/Settings';
import { xpertUnitSummaryCourseApp } from '@src/widgets/XpertUnitSummaryCourseApp';

import { PagesAndResources, PagesAndResourcesAccess } from '.';
import {
  getDiscussionsProvidersUrl,
  getDiscussionsSettingsUrl,
} from '@src/widgets/DiscussionsCourseApp/settings/data/api';

import messages from './messages';

// Mock authz hooks
jest.mock('@src/authz/hooks', () => ({
  ...jest.requireActual('@src/authz/hooks'),
  useCourseUserPermissions: jest.fn(),
}));

const mockPlugin = (slotId: string, identifier: string) => ({
  slotId,
  id: 'org.example.widget.mockPlugin',
  op: WidgetOperationTypes.APPEND as const,
  element: <div data-testid={identifier}>HELLO</div>,
});

const courseId = 'course-v1:edX+TestX+Test_Course';

const renderComponent = () =>
  render(
    <CourseAuthoringProvider courseId={courseId}>
      <Routes>
        <Route element={<PagesAndResourcesAccess />}>
          <Route path="*" element={<PagesAndResources />} />
        </Route>
      </Routes>
    </CourseAuthoringProvider>,
  );

describe('PagesAndResources', () => {
  let axiosMock;

  beforeEach(() => {
    jest.clearAllMocks();
    addSlotOperations([mockPlugin(additionalCoursePluginSlotId, 'additional_course_plugin')]);

    // Set up waffle flags to disable authz by default
    mockWaffleFlags({ enableAuthzCourseAuthoring: false });

    // Default: authz disabled allows everything
    jest.mocked(useCourseUserPermissions).mockReturnValue({
      isLoading: false,
      isAuthzEnabled: false,
      canViewPagesAndResources: true,
      canManagePagesAndResources: true,
    } as ReturnType<typeof useCourseUserPermissions>);

    ({ axiosMock } = initializeMocks());
    // Default: no course apps installed. Override per-test with axiosMock as needed.
    axiosMock.onGet(`${getCourseAppsApiUrl()}/${courseId}`).reply(200, []);
  });

  // Helper to set up permission mocks
  const mockPermissions = (canView: boolean, canManage: boolean) => {
    mockWaffleFlags({ enableAuthzCourseAuthoring: true });
    jest.mocked(useCourseUserPermissions).mockReturnValue({
      isLoading: false,
      isAuthzEnabled: true,
      canViewPagesAndResources: canView,
      canManagePagesAndResources: canManage,
    } as ReturnType<typeof useCourseUserPermissions>);
  };

  it('sets the page title through Helmet', async () => {
    axiosMock
      .onGet(getCourseDetailsUrl(courseId, defaultUser.username))
      .reply(200, { course_id: courseId, name: 'Demo course' });

    renderComponent();

    await waitFor(() => {
      expect(Helmet.peek().title).toEqual(
        `${messages.heading.defaultMessage} | Demo course | ${getSiteConfig().siteName}`,
      );
    });
  });

  it('has one main landmark', async () => {
    renderComponent();

    const heading = await screen.findByRole('heading', { name: messages.heading.defaultMessage });
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('main')).toContainElement(heading);
  });

  it('links to the course in Learning, when Learning is an app of the site', async () => {
    addTestApp({ routes: [{ path: '/learning/course/:courseId', handle: { roles: [learningCourseRole] } }] });
    renderComponent();

    const viewLive = await screen.findByRole('link', { name: messages.viewLiveButton.defaultMessage });
    expect(viewLive).toHaveAttribute('href', `/learning/course/${courseId}`);
    expect(viewLive).toHaveAttribute('target', '_blank');
  });

  it('has no "View live" button when Learning is not an app of the site', async () => {
    renderComponent();

    expect(await screen.findByRole('heading', { name: messages.heading.defaultMessage })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: messages.viewLiveButton.defaultMessage })).not.toBeInTheDocument();
  });

  it('has no "View live" button when Learning is only an external route, which would not know the course', async () => {
    mergeSiteConfig({ externalRoutes: [{ role: learningCourseRole, url: 'http://learning.example.com/' }] });
    renderComponent();

    expect(await screen.findByRole('heading', { name: messages.heading.defaultMessage })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: messages.viewLiveButton.defaultMessage })).not.toBeInTheDocument();
  });

  it('doesn\'t show content permissions section if relevant apps are not enabled', async () => {
    renderComponent();

    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Content permissions' })).not.toBeInTheDocument());
    await waitFor(() => expect(screen.queryByTestId('additional_course_plugin')).toBeInTheDocument());
  });

  it('show content permissions section if Learning Assistant app is enabled', async () => {
    axiosMock.onGet(`${getCourseAppsApiUrl()}/${courseId}`).reply(200, [
      {
        id: 'learning_assistant',
        enabled: true,
        name: 'Learning Assistant',
        description: 'Learning Assistant description',
        allowed_operations: {
          configure: false,
          enable: true,
        },
        documentation_links: {},
      },
    ]);

    renderComponent();

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Content permissions' })).toBeInTheDocument());
    await waitFor(() => expect(screen.getByText('Learning Assistant')).toBeInTheDocument());
    // The only slot for extra cards is at the end of the main grid, not in this section.
    expect(screen.getAllByTestId('additional_course_plugin')).toHaveLength(1);
  });

  it('show content permissions section if Xpert learning summaries app is enabled', async () => {
    axiosMock.onGet(`${getCourseAppsApiUrl()}/${courseId}`).reply(200, [
      {
        id: 'xpert_unit_summary',
        enabled: false,
        name: 'Xpert unit summaries',
        description: 'Use generative AI to summarize course content and reinforce learning.',
        allowed_operations: {
          enable: true,
          configure: true,
        },
        documentation_links: {
          learn_more_configuration: 'https://openai.com/',
        },
      },
    ]);

    renderComponent();

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Content permissions' })).toBeInTheDocument());
    await waitFor(() => expect(screen.getByText('Xpert unit summaries')).toBeInTheDocument());
    // The only slot for extra cards is at the end of the main grid, not in this section.
    expect(screen.getAllByTestId('additional_course_plugin')).toHaveLength(1);
  });

  // Authoring ships the Xpert unit summaries' settings form but does not insert it by default. A site whose backend has
  // that course app adds the form's app.
  it.each([
    ['has no settings button on the Xpert card by default', false],
    ['has a settings button on the Xpert card in a site that adds its settings', true],
  ])('%s', async (_, added) => {
    addCourseAppSettingsApps();
    if (added) {
      addTestApp(xpertUnitSummaryCourseApp);
    }
    axiosMock.onGet(`${getCourseAppsApiUrl()}/${courseId}`).reply(200, [
      {
        id: 'xpert_unit_summary',
        enabled: false,
        name: 'Xpert unit summaries',
        description: 'Use generative AI to summarize course content and reinforce learning.',
        allowed_operations: { enable: true, configure: true },
        documentation_links: {},
      },
    ]);

    renderComponent();

    expect(await screen.findByText('Xpert unit summaries')).toBeInTheDocument();
    expect(!!screen.queryByRole('button', { name: messages.settings.defaultMessage })).toBe(added);
  });

  describe('permission integration', () => {
    it('shows PermissionDeniedAlert when user has no VIEW or EDIT permissions', async () => {
      mockPermissions(false, false);

      renderComponent();

      await waitFor(() => expect(screen.getByTestId('permissionDeniedAlert')).toBeInTheDocument());
    });

    it('does NOT show PermissionDeniedAlert when user has VIEW permission', async () => {
      mockPermissions(true, false);

      renderComponent();

      await waitFor(() => expect(screen.queryByTestId('permissionDeniedAlert')).not.toBeInTheDocument());
    });

    it('does NOT show PermissionDeniedAlert when user has EDIT permission', async () => {
      mockPermissions(true, true);

      renderComponent();

      await waitFor(() => expect(screen.queryByTestId('permissionDeniedAlert')).not.toBeInTheDocument());
    });
  });

  describe('settings routes', () => {
    const listingPath = `/course/${courseId}/pages-and-resources`;
    let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];
    let mockShowToast: ReturnType<typeof initializeMocks>['mockShowToast'];

    const Navigation = () => {
      const { pathname } = useLocation();
      const navigate = useNavigate();
      return (
        <>
          <output aria-label="Current location">{pathname}</output>
          <button onClick={() => navigate(-1)}>Go back</button>
        </>
      );
    };

    // The settings panels are child routes of the page in the route tree (`src/routes.tsx`), so render that part of
    // the tree, under the access guard as in the site.
    const renderSettingsRoute = async (route: string, previousPath?: string) => {
      const settingsPath = `${listingPath}/${route}`;
      const result = renderRoutes([
        {
          element: (
            <CourseAuthoringProvider courseId={courseId}>
              <Navigation />
              <Outlet />
            </CourseAuthoringProvider>
          ),
          children: [
            {
              path: '/course/:courseId',
              children: [{ element: <PagesAndResourcesAccess />, children: pagesAndResourcesRoutes }],
            },
            { path: '*', element: <p>Previous page</p> },
          ],
        },
      ], previousPath ?? settingsPath);
      if (previousPath) {
        await act(async () => {
          await result.router.navigate(settingsPath);
        });
      }
      return result;
    };

    const requested = (url: string) => axiosMock.history.get.some(request => request.url === url);

    beforeEach(() => {
      const mocks = initializeMocks();
      addCourseAppSettingsApps();
      axiosMock = mocks.axiosMock;
      mockShowToast = mocks.mockShowToast;
      axiosMock.onGet(getCourseDetailsUrl(courseId, 'abc123')).reply(200, { course_id: courseId, name: 'Test course' });
      axiosMock.onGet(`${getCourseAppsApiUrl()}/${courseId}`).reply(200, [
        { id: 'calculator', name: 'Calculator', description: 'Course calculator', enabled: true },
        { id: 'ora_settings', name: 'ORA', description: 'Open response assessments', enabled: true },
      ]);
      axiosMock.onGet(getCourseAdvancedSettingsApiUrl(courseId)).reply(200, {
        force_on_flexible_peer_openassessments: { value: false },
      });
      axiosMock.onGet(getDiscussionsProvidersUrl(courseId)).reply(200, {
        active: 'piazza',
        features: [],
        available: {
          piazza: {
            features: [],
            external_links: {},
            messages: [],
            has_full_support: false,
            admin_only_config: false,
          },
        },
      });
      axiosMock.onGet(getDiscussionsSettingsUrl(courseId)).reply(200, {
        context_key: courseId,
        enabled: true,
        provider_type: 'piazza',
        lti_configuration: {
          lti_1p1_client_key: 'client_key',
          lti_1p1_client_secret: 'client_secret',
          lti_1p1_launch_url: 'https://example.com/discussions',
        },
        plugin_configuration: {},
      });
    });

    it.each([
      'calculator/settings',
      'ora_settings/settings',
      'discussion',
      'discussion/settings',
      'discussion/configure/piazza',
    ])('redirects view-only users from %s without mounting settings', async route => {
      mockPermissions(true, false);
      await renderSettingsRoute(route);

      await waitFor(() => expect(screen.getByLabelText('Current location').textContent).toBe(listingPath));
      expect(await screen.findByRole('heading', { name: 'Pages & Resources' })).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(requested(getCourseAdvancedSettingsApiUrl(courseId))).toBe(false);
      expect(requested(getDiscussionsProvidersUrl(courseId))).toBe(false);
      expect(requested(getDiscussionsSettingsUrl(courseId))).toBe(false);
      expect(mockShowToast).not.toHaveBeenCalled();
    });

    it('replaces the blocked settings history entry', async () => {
      mockPermissions(true, false);
      const user = userEvent.setup();
      await renderSettingsRoute('ora_settings/settings', '/previous');

      await waitFor(() => expect(screen.getByLabelText('Current location').textContent).toBe(listingPath));
      await user.click(screen.getByRole('button', { name: 'Go back' }));
      expect(await screen.findByText('Previous page')).toBeVisible();
    });

    it.each([
      ['calculator/settings', 'Configure calculator', 'calculator/settings'],
      ['ora_settings/settings', 'Configure Flexible Peer Grading', 'ora_settings/settings'],
      // Every discussions settings URL leads to `discussion/settings`.
      ['discussion', 'Configure discussions', 'discussion/settings'],
      ['discussion/settings', 'Configure discussions', 'discussion/settings'],
      ['discussion/configure/piazza', 'Configure discussions', 'discussion/settings'],
    ])('lets managers open %s', async (route, title, settingsRoute) => {
      mockPermissions(true, true);
      await renderSettingsRoute(route);

      expect(await screen.findByRole('dialog', { name: title })).toBeVisible();
      expect(screen.getByLabelText('Current location').textContent).toBe(`${listingPath}/${settingsRoute}`);
    });

    it('keeps settings available with AuthZ disabled', async () => {
      await renderSettingsRoute('calculator/settings');

      expect(await screen.findByRole('dialog', { name: 'Configure calculator' })).toBeVisible();
    });

    it('shows the course app\'s own settings', async () => {
      axiosMock.onGet(`${getCourseAppsApiUrl()}/${courseId}`).reply(200, [{
        id: 'wiki',
        name: 'Wiki',
        description: 'Wiki description',
        enabled: false,
        documentation_links: {},
        allowed_operations: { enable: true, configure: true },
      }]);
      axiosMock.onGet(getCourseAdvancedSettingsApiUrl(courseId)).reply(200, {
        allow_public_wiki_access: { value: false },
      });
      await renderSettingsRoute('wiki/settings');

      await screen.findByText(/The course wiki can be set up/);
      const dialog = screen.getByRole('dialog', { name: 'Configure wiki' });
      expect(dialog.querySelector('#enable-wiki-toggleHelpText')).toContainHTML('The course wiki can be set up');
    });

    it('closes the settings back to the page', async () => {
      const user = userEvent.setup();
      await renderSettingsRoute('calculator/settings');

      await user.click(
        within(await screen.findByRole('dialog', { name: 'Configure calculator' })).getByRole(
          'button',
          { name: 'Cancel' },
        ),
      );

      await waitFor(() => expect(screen.getByLabelText('Current location').textContent).toBe(listingPath));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('shows an error for a course app with no settings', async () => {
      await renderSettingsRoute('invalid-plugin/settings');

      expect(await screen.findByText(messages.errorShowingConfiguration.defaultMessage)).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('shows an error for a course app whose settings widget a site removed', async () => {
      addSlotOperations([{
        slotId: 'org.openedx.frontend.slot.authoring.courseAppSettings.v1',
        op: WidgetOperationTypes.REMOVE,
        relatedId: 'org.openedx.frontend.widget.authoring.calculatorCourseAppSettings.v1',
      }]);
      await renderSettingsRoute('calculator/settings');

      expect(await screen.findByText(messages.errorShowingConfiguration.defaultMessage)).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('shows the settings another app provides for a course app of its own, with the slot\'s props', async () => {
      const Settings = jest.fn(({ onClose }: { onClose: () => void; }) => (
        <button type="button" onClick={onClose}>Close my settings</button>
      ));
      addTestApp({
        slots: [{
          slotId: 'org.openedx.frontend.slot.authoring.courseAppSettings.v1',
          id: 'org.example.widget.myCourseAppSettings',
          role: 'org.openedx.frontend.role.authoring.courseAppSettings.my_course_app',
          op: WidgetOperationTypes.APPEND,
          component: Settings,
        }],
      });
      const user = userEvent.setup();
      await renderSettingsRoute('my_course_app/settings');

      await user.click(await screen.findByRole('button', { name: 'Close my settings' }));

      expect(Settings.mock.calls[0][0]).toEqual({
        courseAppId: 'my_course_app',
        courseId,
        onClose: expect.any(Function),
      });
      await waitFor(() => expect(screen.getByLabelText('Current location').textContent).toBe(listingPath));
    });
  });
});
