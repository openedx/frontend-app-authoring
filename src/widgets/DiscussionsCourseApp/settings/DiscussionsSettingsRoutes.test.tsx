import { NavigationType, Outlet, useLocation } from 'react-router-dom';

import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import { getCourseAppsApiUrl, getCourseDetailsUrl } from '@src/data/api';
import { mockWaffleFlags } from '@src/data/apiHooks.mock';
import { PagesAndResourcesAccess } from '@src/pages-and-resources';
// The route tree loads the panels lazily, and the slot loads the settings form lazily. Import both up front, so the
// first test does not pay for it.
import '@src/pages/PagesAndResourcesPanels';
import { pagesAndResourcesRoutes } from '@src/routes';
import { addCourseAppSettingsApps } from '@src/slots/CourseAppSettingsSlot/testUtils';
import {
  act,
  initializeMocks,
  renderRoutes,
  screen,
  userEvent,
  waitFor,
} from '@src/testUtils';

import { getDiscussionsProvidersUrl, getDiscussionsSettingsUrl } from './data/api';
import './DiscussionsSettings';
import { generatePiazzaApiResponse, generateProvidersApiResponse } from './factories/mockApiResponses';

const courseId = 'course-v1:edX+TestX+Test_Course';
const listingPath = `/course/${courseId}/pages-and-resources`;
const settingsPath = `${listingPath}/discussion/settings`;

const CurrentLocation = () => {
  const { pathname, search } = useLocation();
  return <output aria-label="Current location">{`${pathname}${search}`}</output>;
};

// The discussions settings form is the `discussion` course app's widget. The Pages & Resources page shows it on its
// `:appId/settings` child route, so render that part of the route tree, under the page's access guard as in a site.
const renderDiscussionsRoute = (route: string) =>
  renderRoutes([
    {
      element: (
        <CourseAuthoringProvider courseId={courseId}>
          <CurrentLocation />
          <Outlet />
        </CourseAuthoringProvider>
      ),
      children: [{
        path: '/course/:courseId',
        children: [{ element: <PagesAndResourcesAccess />, children: pagesAndResourcesRoutes }],
      }],
    },
  ], `${listingPath}/${route}`);

const currentLocation = () => screen.getByLabelText('Current location').textContent;

describe('Discussions settings routes', () => {
  let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];

  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
    addCourseAppSettingsApps();
    mockWaffleFlags({ enableAuthzCourseAuthoring: false });
    axiosMock.onGet(getCourseDetailsUrl(courseId, 'abc123')).reply(200, { course_id: courseId, name: 'Test course' });
    axiosMock.onGet(`${getCourseAppsApiUrl()}/${courseId}`).reply(200, []);
    axiosMock.onGet(getDiscussionsProvidersUrl(courseId)).reply(200, generateProvidersApiResponse(false));
    axiosMock.onGet(getDiscussionsSettingsUrl(courseId)).reply(200, generatePiazzaApiResponse(true));
  });

  it('moves between the provider list and a provider\'s settings, then closes back to the page', async () => {
    const user = userEvent.setup();
    // Where the discussions card's gear leads.
    renderDiscussionsRoute('discussion/settings');

    expect(await screen.findByRole('dialog', { name: 'Configure discussions' })).toBeVisible();
    expect(await screen.findByTestId('appList')).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'Select Piazza' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(currentLocation()).toBe(`${settingsPath}?provider=piazza`));
    expect(await screen.findByTestId('ltiConfigForm')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => expect(currentLocation()).toBe(settingsPath));
    expect(await screen.findByTestId('appList')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Select Piazza' })).toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(currentLocation()).toBe(listingPath));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Pages & Resources' })).toBeVisible();
  });

  it('moves between the steps with the browser\'s Back and Forward', async () => {
    const user = userEvent.setup();
    const { router } = renderDiscussionsRoute('discussion/settings');
    expect(await screen.findByTestId('appList')).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'Select Piazza' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByTestId('ltiConfigForm')).toBeInTheDocument();
    // Next pushed a history entry.
    expect(router.state.historyAction).toBe(NavigationType.Push);

    await act(async () => {
      await router.navigate(-1);
    });
    await waitFor(() => expect(currentLocation()).toBe(settingsPath));
    expect(await screen.findByTestId('appList')).toBeInTheDocument();
    expect(screen.queryByTestId('ltiConfigForm')).not.toBeInTheDocument();

    await act(async () => {
      await router.navigate(1);
    });
    await waitFor(() => expect(currentLocation()).toBe(`${settingsPath}?provider=piazza`));
    expect(await screen.findByTestId('ltiConfigForm')).toBeInTheDocument();
    expect(screen.queryByTestId('appList')).not.toBeInTheDocument();
  });

  it('opens a provider\'s settings directly', async () => {
    renderDiscussionsRoute('discussion/settings?provider=piazza');

    expect(await screen.findByRole('dialog', { name: 'Configure discussions' })).toBeVisible();
    expect(await screen.findByTestId('ltiConfigForm')).toBeInTheDocument();
    expect(screen.queryByTestId('appList')).not.toBeInTheDocument();
  });

  it('closes back to the page once the settings are saved', async () => {
    const user = userEvent.setup();
    axiosMock.onPost(getDiscussionsSettingsUrl(courseId)).reply(200, generatePiazzaApiResponse(true));
    renderDiscussionsRoute('discussion/settings?provider=piazza');

    await screen.findByTestId('ltiConfigForm');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(currentLocation()).toBe(listingPath));
    expect(axiosMock.history.post).toHaveLength(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Pages & Resources' })).toBeVisible();
  });

  it.each([
    ['discussion', settingsPath, 'appList'],
    ['discussion/configure/piazza', `${settingsPath}?provider=piazza`, 'ltiConfigForm'],
  ])('sends the old address %s to %s, in place of it in the history', async (route, expected, testId) => {
    const { router } = renderDiscussionsRoute(route);

    await waitFor(() => expect(currentLocation()).toBe(expected));
    expect(await screen.findByTestId(testId)).toBeInTheDocument();
    // With a push, Back would return to the old address, which would send the author to the settings again.
    expect(router.state.historyAction).toBe(NavigationType.Replace);
  });
});
