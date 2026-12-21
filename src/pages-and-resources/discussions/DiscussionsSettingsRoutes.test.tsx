import { Outlet, useLocation } from 'react-router-dom';

import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import { getCourseAppsApiUrl, getCourseDetailsUrl } from '@src/data/api';
import { mockWaffleFlags } from '@src/data/apiHooks.mock';
import { PagesAndResourcesAccess } from '@src/pages-and-resources';
// The route tree loads the panels lazily: load them up front, so the first test does not pay for it.
import '@src/pages/PagesAndResourcesPanels';
import { pagesAndResourcesRoutes } from '@src/routes';
import {
  initializeMocks,
  renderRoutes,
  screen,
  userEvent,
  waitFor,
} from '@src/testUtils';

import { getDiscussionsProvidersUrl, getDiscussionsSettingsUrl } from './data/api';
import { generatePiazzaApiResponse, generateProvidersApiResponse } from './factories/mockApiResponses';

const courseId = 'course-v1:edX+TestX+Test_Course';
const listingPath = `/course/${courseId}/pages-and-resources`;

const CurrentLocation = () => {
  const { pathname } = useLocation();
  return <output aria-label="Current location">{pathname}</output>;
};

// The discussions settings are child routes of the Pages & Resources page in the route tree, so render that part of
// the tree, under the page's access guard as in the site.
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
  beforeEach(() => {
    const { axiosMock } = initializeMocks();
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
    await waitFor(() => expect(currentLocation()).toBe(`${listingPath}/discussion/configure/piazza`));
    expect(await screen.findByTestId('ltiConfigForm')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => expect(currentLocation()).toBe(`${listingPath}/discussion`));
    expect(await screen.findByTestId('appList')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Select Piazza' })).toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(currentLocation()).toBe(listingPath));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Pages & Resources' })).toBeVisible();
  });

  it('opens a provider\'s settings directly', async () => {
    renderDiscussionsRoute('discussion/configure/piazza');

    expect(await screen.findByRole('dialog', { name: 'Configure discussions' })).toBeVisible();
    expect(await screen.findByTestId('ltiConfigForm')).toBeInTheDocument();
    expect(screen.queryByTestId('appList')).not.toBeInTheDocument();
  });
});
