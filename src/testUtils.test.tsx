import {
  getAppConfig,
  getAuthenticatedUser,
  getSiteConfig,
  mergeAppConfig,
  mergeSiteConfig,
  Slot,
  useAppConfig,
  WidgetOperationTypes,
} from '@openedx/frontend-base';
import { Outlet, useParams } from 'react-router-dom';

import { getAuthoringConfig, useAuthoringConfig } from './config';
import { appId } from './constants';
import {
  addSlotOperations,
  addTestApp,
  defaultUser,
  initializeMocks,
  makeTestUser,
  render,
  renderRoutes,
  screen,
} from './testUtils';

const testSlotId = 'org.openedx.frontend.slot.authoring.testUtilsTest.v1';

describe('testUtils', () => {
  describe('config between tests', () => {
    // These two run in order: the first changes config, the second checks it was put back.
    it('lets a test change site and app config', () => {
      mergeSiteConfig({ cmsBaseUrl: 'http://changed.example.com' });
      mergeAppConfig(appId, { ENABLE_COURSE_IMPORT_IN_LIBRARY: false, STUDIO_SHORT_NAME: 'Changed' });
      addTestApp({ config: { SOME_KEY: 'value' } });
      expect(getSiteConfig().cmsBaseUrl).toEqual('http://changed.example.com');
      expect(getAuthoringConfig().ENABLE_COURSE_IMPORT_IN_LIBRARY).toBe(false);
      expect(getAuthoringConfig().STUDIO_SHORT_NAME).toEqual('Changed');
      expect(getSiteConfig().apps).toHaveLength(2);
    });

    it('puts the test site config back before the next test', () => {
      expect(getSiteConfig().cmsBaseUrl).toEqual('http://localhost:18010');
      // The test site's value, not the production default (which is `false`).
      expect(getAuthoringConfig().ENABLE_COURSE_IMPORT_IN_LIBRARY).toBe(true);
      expect(getAuthoringConfig().STUDIO_SHORT_NAME).toEqual('Studio');
      expect(getSiteConfig().apps).toHaveLength(1);
    });

    it('registers the app with its default config', () => {
      // Not in `site.config.test.tsx`: comes from `defaultConfig`.
      expect(getAppConfig(appId).MEILISEARCH_ENABLED).toBe(false);
    });

    it('keeps config set before initializeMocks()', () => {
      mergeSiteConfig({ cmsBaseUrl: 'http://before.example.com' });
      mergeAppConfig(appId, { EXAMS_BASE_URL: 'http://exams.example.com' });
      initializeMocks();
      expect(getSiteConfig().cmsBaseUrl).toEqual('http://before.example.com');
      expect(getAuthoringConfig().EXAMS_BASE_URL).toEqual('http://exams.example.com');
    });
  });

  describe('initializeMocks()', () => {
    it('authenticates the default user', () => {
      initializeMocks();
      expect(getAuthenticatedUser()).toEqual(defaultUser);
      expect(defaultUser.administrator).toBe(true);
    });

    it('fills in what a given user leaves out', () => {
      initializeMocks({ user: { userId: 7, username: 'someone' } });
      expect(getAuthenticatedUser()).toEqual(makeTestUser({ userId: 7, username: 'someone' }));
      expect(getAuthenticatedUser()?.administrator).toBe(false);
    });
  });

  describe('render()', () => {
    const ConfigReader = () => {
      const { STUDIO_SHORT_NAME } = useAuthoringConfig();
      const appConfig = useAppConfig();
      return <p>{STUDIO_SHORT_NAME} {String(appConfig.ENABLE_CHECKLIST_QUALITY)}</p>;
    };

    it('provides the current app, so its config hooks work', () => {
      initializeMocks();
      mergeAppConfig(appId, { STUDIO_SHORT_NAME: 'Test Studio' });
      render(<ConfigReader />);
      expect(screen.getByText('Test Studio true')).toBeInTheDocument();
    });

    it('renders slot operations added for the test', () => {
      initializeMocks();
      addSlotOperations([{
        slotId: testSlotId,
        id: 'org.openedx.frontend.widget.authoring.testUtilsTest.v1',
        op: WidgetOperationTypes.APPEND,
        element: <p>Added widget</p>,
      }]);
      render(<Slot id={testSlotId} />);
      expect(screen.getByText('Added widget')).toBeInTheDocument();
    });

    it('mounts the providers of an added app', () => {
      initializeMocks();
      addTestApp({ providers: [({ children }) => <div data-testid="test-provider">{children}</div>] });
      render(<p>Inside</p>);
      expect(screen.getByTestId('test-provider')).toHaveTextContent('Inside');
    });
  });

  describe('renderRoutes()', () => {
    const Page = () => {
      const { courseId } = useParams();
      const { STUDIO_SHORT_NAME } = useAuthoringConfig();
      return <p>{STUDIO_SHORT_NAME} course {courseId}</p>;
    };

    it('renders a route tree at a path', async () => {
      initializeMocks();
      const { router } = renderRoutes([{
        path: '/authoring',
        element: <Outlet />,
        children: [{ path: 'course/:courseId', element: <Page /> }],
      }], '/authoring/course/course-v1:Org+1+2');
      expect(await screen.findByText('Studio course course-v1:Org+1+2')).toBeInTheDocument();
      expect(router.state.location.pathname).toEqual('/authoring/course/course-v1:Org+1+2');
    });
  });
});
