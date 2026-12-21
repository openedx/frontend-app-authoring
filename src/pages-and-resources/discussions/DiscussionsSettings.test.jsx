import ReactDOM from 'react-dom';
import { PageWrap, mergeAppConfig, getSiteConfig } from '@openedx/frontend-base';
import {
  act,
  findByRole,
  fireEvent,
  getByRole,
  initializeMocks,
  queryByLabelText,
  queryByRole,
  queryByTestId,
  queryByText,
  render,
  screen,
  userEvent,
  waitFor,
  waitForElementToBeRemoved,
} from '@src/testUtils';
import {
  Link,
  Routes,
  Route,
  useLocation,
} from 'react-router-dom';
import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import { getCourseDetailsUrl } from '@src/data/api';
import ConnectionErrorAlert from '@src/generic/ConnectionErrorAlert';
import PagesAndResourcesProvider from '@src/pages-and-resources/PagesAndResourcesProvider';
import ltiMessages from './app-config-form/apps/lti/messages';
import appMessages from './app-config-form/messages';
import messages from './app-list/messages';
import settingsMessages from './messages';
import { getDiscussionsProvidersUrl, getDiscussionsSettingsUrl } from './data/api';
import DiscussionsSettings from './DiscussionsSettings';
import { appId } from '@src/constants';
import { getAuthoringConfig } from '@src/config';
import {
  courseDetailResponse,
  generatePiazzaApiResponse,
  generateProvidersApiResponse,
  legacyApiResponse,
  piazzaApiResponse,
} from './factories/mockApiResponses';

// Still the real alert, but it records every render, so a test can tell whether it ever showed up.
jest.mock('@src/generic/ConnectionErrorAlert', () => {
  const { createElement } = jest.requireActual('react');
  const { default: Actual } = jest.requireActual('@src/generic/ConnectionErrorAlert');
  return { __esModule: true, default: jest.fn((props) => createElement(Actual, props)) };
});

const courseId = 'course-v1:edX+TestX+Test_Course';
let axiosMock;
let queryClient;
let container;

// Modal creates a portal. Overriding ReactDOM.createPortal allows portals to be tested in jest.
ReactDOM.createPortal = jest.fn(node => node);

const LocationDisplay = () => {
  const location = useLocation();
  return <div data-testid="location-display">{location.pathname}</div>;
};

function renderComponent(route) {
  const wrapper = render(
    <CourseAuthoringProvider courseId={courseId}>
      <PagesAndResourcesProvider courseId={courseId}>
        <Routes>
          <Route
            path={`/course/${courseId}/pages-and-resources/discussion/configure/:appId`}
            element={
              <PageWrap>
                <DiscussionsSettings />
              </PageWrap>
            }
          />
          <Route
            path={`/course/${courseId}/pages-and-resources/discussion`}
            element={
              <PageWrap>
                <DiscussionsSettings />
              </PageWrap>
            }
          />
          {/* Where closing the modal leads, with a way to open it again. */}
          <Route
            path={`/course/${courseId}/pages-and-resources`}
            element={
              <Link to={`/course/${courseId}/pages-and-resources/discussion/configure/piazza`}>
                Configure Piazza
              </Link>
            }
          />
        </Routes>
        <LocationDisplay />
      </PagesAndResourcesProvider>
    </CourseAuthoringProvider>,
    { routerProps: { initialEntries: [route] } },
  );
  container = wrapper.container;
}

const providersRequestCount = () =>
  axiosMock.history.get.filter(request => request.url === getDiscussionsProvidersUrl(courseId)).length;

const settingsRequestCount = () =>
  axiosMock.history.get.filter(request => request.url === getDiscussionsSettingsUrl(courseId)).length;

describe('DiscussionsSettings', () => {
  let user;
  beforeEach(() => {
    user = userEvent.setup();
    const username = 'abc123';
    ({ axiosMock, queryClient } = initializeMocks({
      user: {
        userId: 3,
        username,
        administrator: true,
        roles: [],
      },
    }));
    axiosMock
      .onGet(getCourseDetailsUrl(courseId, username))
      .reply(200, { courseId, name: 'Course Test' });
  });

  describe('with successful network connections', () => {
    beforeEach(() => {
      axiosMock.onGet(getDiscussionsProvidersUrl(courseId))
        .reply(200, generateProvidersApiResponse(false));
      axiosMock.onGet(getDiscussionsSettingsUrl(courseId))
        .reply(200, generatePiazzaApiResponse(true));
    });

    test('sets selection step from routes', async () => {
      renderComponent(`/course/${courseId}/pages-and-resources/discussion`);
      // This is an important line that ensures the spinner has been removed - and thus our main
      // content has been loaded - prior to proceeding with our expectations.
      await waitForElementToBeRemoved(screen.queryByRole('status'));

      expect(queryByTestId(container, 'appList')).toBeInTheDocument();
      expect(queryByTestId(container, 'appConfigForm')).not.toBeInTheDocument();
    });

    test('sets settings step from routes', async () => {
      renderComponent(`/course/${courseId}/pages-and-resources/discussion/configure/piazza`);
      // This is an important line that ensures the spinner has been removed - and thus our main
      // content has been loaded - prior to proceeding with our expectations.
      await waitForElementToBeRemoved(screen.queryByRole('status'));

      expect(queryByTestId(container, 'appList')).not.toBeInTheDocument();
      expect(queryByTestId(container, 'appConfigForm')).toBeInTheDocument();
    });

    test('successfully advances to settings step for lti', async () => {
      renderComponent(`/course/${courseId}/pages-and-resources/discussion`);
      // This is an important line that ensures the spinner has been removed - and thus our main
      // content has been loaded - prior to proceeding with our expectations.
      await waitForElementToBeRemoved(screen.queryByRole('status'));

      await user.click(queryByLabelText(container, 'Select Piazza'));
      await user.click(queryByText(container, messages.nextButton.defaultMessage));

      expect(queryByTestId(container, 'appList')).not.toBeInTheDocument();
      expect(queryByTestId(container, 'appConfigForm')).toBeInTheDocument();
      expect(queryByTestId(container, 'ltiConfigForm')).toBeInTheDocument();
      expect(queryByTestId(container, 'legacyConfigForm')).not.toBeInTheDocument();
    });

    test('successfully advances to settings step for legacy', async () => {
      axiosMock.onGet(getDiscussionsProvidersUrl(courseId)).reply(200, generateProvidersApiResponse(false, 'legacy'));
      axiosMock.onGet(getDiscussionsSettingsUrl(courseId)).reply(200, legacyApiResponse);

      renderComponent(`/course/${courseId}/pages-and-resources/discussion`);
      // This is an important line that ensures the spinner has been removed - and thus our main
      // content has been loaded - prior to proceeding with our expectations.
      await waitForElementToBeRemoved(screen.queryByRole('status'));

      await user.click(queryByLabelText(container, 'Select Open edX (legacy)'));
      await user.click(queryByText(container, messages.nextButton.defaultMessage));

      expect(queryByTestId(container, 'appList')).not.toBeInTheDocument();
      expect(queryByTestId(container, 'appConfigForm')).toBeInTheDocument();
      expect(queryByTestId(container, 'ltiConfigForm')).not.toBeInTheDocument();
      expect(queryByTestId(container, 'legacyConfigForm')).toBeInTheDocument();
    });

    test('successfully goes back to first step', async () => {
      renderComponent(`/course/${courseId}/pages-and-resources/discussion/configure/piazza`);
      // This is an important line that ensures the spinner has been removed - and thus our main
      // content has been loaded - prior to proceeding with our expectations.
      await waitForElementToBeRemoved(screen.queryByRole('status'));

      expect(queryByTestId(container, 'appConfigForm')).toBeInTheDocument();

      await waitFor(() => user.click(queryByText(container, appMessages.backButton.defaultMessage)));

      await waitFor(() => {
        expect(queryByTestId(container, 'appList')).toBeInTheDocument();
        expect(queryByTestId(container, 'appConfigForm')).not.toBeInTheDocument();
      });
    });

    test('successfully closes the modal', async () => {
      renderComponent(`/course/${courseId}/pages-and-resources/discussion`);
      // This is an important line that ensures the spinner has been removed - and thus our main
      // content has been loaded - prior to proceeding with our expectations.
      await waitForElementToBeRemoved(screen.queryByRole('status'));

      expect(queryByTestId(container, 'appList')).toBeInTheDocument();

      await user.click(queryByLabelText(container, 'Close'));

      expect(queryByTestId(container, 'appList')).not.toBeInTheDocument();
      expect(queryByTestId(container, 'appConfigForm')).not.toBeInTheDocument();
    });

    test('successfully submit the modal', async () => {
      renderComponent(`/course/${courseId}/pages-and-resources/discussion`);
      axiosMock.onPost(getDiscussionsSettingsUrl(courseId)).reply(200, generatePiazzaApiResponse(true));

      // This is an important line that ensures the spinner has been removed - and thus our main
      // content has been loaded - prior to proceeding with our expectations.
      await waitForElementToBeRemoved(screen.queryByRole('status'));

      await user.click(screen.getByLabelText('Select Piazza'));

      // Have to use fireEvent.click with these Stepper buttons so that the
      // onClick handler is triggered. (await user.click doesn't trigger onClick).
      await act(async () => {
        fireEvent.click(getByRole(container, 'button', { name: 'Next' }));
      });
      // Wait for the settings of the selected provider to load.
      await screen.findByTestId('ltiConfigForm');
      const providersRequestsBeforeSave = providersRequestCount();
      await act(async () => {
        fireEvent.click(getByRole(container, 'button', { name: 'Save' }));
      });

      // This is an important line that ensures the Close button has been removed, which implies that
      // the full screen modal has been closed following our click of Apply.  Once this has happened,
      // then it's safe to proceed with our expectations.
      await waitFor(() => expect(screen.queryByRole(container, 'button', { name: 'Close' })).toBeNull());

      // Confirm route is correct
      const locationDisplay = await screen.findByTestId('location-display');
      await waitFor(() => expect(locationDisplay.textContent).toEqual(`/course/${courseId}/pages-and-resources`));

      // Saving can change the provider in use, so the providers are loaded again.
      expect(providersRequestCount()).toBeGreaterThan(providersRequestsBeforeSave);
      expect(JSON.parse(axiosMock.history.post[0].data)).toEqual(expect.objectContaining({
        context_key: courseId,
        provider_type: 'piazza',
      }));
    });

    test('loads the settings again every time the modal is opened', async () => {
      // Like the app, where queries stay fresh for an hour.
      queryClient.setDefaultOptions({ queries: { retry: false, staleTime: 60 * 60_000 } });
      renderComponent(`/course/${courseId}/pages-and-resources/discussion/configure/piazza`);
      await waitForElementToBeRemoved(screen.queryByRole('status'));
      expect(getByRole(container, 'textbox', { name: 'Consumer Key' })).toHaveValue('client_key_123');

      await user.click(screen.getByLabelText('Close'));
      const reopenLink = await screen.findByRole('link', { name: 'Configure Piazza' });

      // The same course fields can be changed elsewhere, Advanced Settings for instance.
      const changedSettings = generatePiazzaApiResponse(true);
      changedSettings.lti_configuration.lti_1p1_client_key = 'changed_key';
      axiosMock.onGet(getDiscussionsSettingsUrl(courseId)).reply(200, changedSettings);
      await user.click(reopenLink);

      expect(await screen.findByDisplayValue('changed_key')).toBeInTheDocument();
      expect(settingsRequestCount()).toBe(2);
    });

    test('just closes the modal after a save, even if loading the settings again would fail', async () => {
      renderComponent(`/course/${courseId}/pages-and-resources/discussion/configure/piazza`);
      await waitForElementToBeRemoved(screen.queryByRole('status'));
      axiosMock.onPost(getDiscussionsSettingsUrl(courseId)).reply(200, generatePiazzaApiResponse(true));
      axiosMock.onGet(getDiscussionsSettingsUrl(courseId)).reply(500);

      const settingsRequestsBeforeSave = settingsRequestCount();

      await user.click(getByRole(container, 'button', { name: 'Save' }));

      const locationDisplay = await screen.findByTestId('location-display');
      await waitFor(() => expect(locationDisplay.textContent).toEqual(`/course/${courseId}/pages-and-resources`));
      expect(axiosMock.history.post).toHaveLength(1);
      // The settings were asked for again, and that failed, but the modal closed without showing it.
      expect(settingsRequestCount()).toBe(settingsRequestsBeforeSave + 1);
      expect(ConnectionErrorAlert).not.toHaveBeenCalled();
    });

    test('marks the settings step incomplete while the form has errors', async () => {
      renderComponent(`/course/${courseId}/pages-and-resources/discussion/configure/piazza`);
      await waitForElementToBeRemoved(screen.queryByRole('status'));

      const consumerKey = getByRole(container, 'textbox', { name: 'Consumer Key' });
      expect(queryByText(container, settingsMessages.Incomplete.defaultMessage)).not.toBeInTheDocument();

      await user.clear(consumerKey);
      await user.tab();
      expect(await screen.findByText(settingsMessages.Incomplete.defaultMessage)).toBeInTheDocument();

      await user.type(consumerKey, 'key');
      await waitFor(() =>
        expect(queryByText(container, settingsMessages.Incomplete.defaultMessage)).not.toBeInTheDocument()
      );
    });

    test('keeps the provider being configured selected when going back', async () => {
      renderComponent(`/course/${courseId}/pages-and-resources/discussion/configure/discourse`);
      await waitForElementToBeRemoved(screen.queryByRole('status'));

      await user.click(getByRole(container, 'button', { name: appMessages.backButton.defaultMessage }));

      await waitFor(() => expect(queryByTestId(container, 'appList')).toBeInTheDocument());
      expect(getByRole(container, 'checkbox', { name: 'Select Discourse' })).toBeChecked();
      expect(getByRole(container, 'checkbox', { name: 'Select Piazza' })).not.toBeChecked();
    });

    test('requires confirmation if changing provider', async () => {
      axiosMock.onGet(`${getSiteConfig().lmsBaseUrl}/api/courses/v1/courses/${courseId}?username=abc123`).reply(
        200,
        courseDetailResponse,
      );

      renderComponent(`/course/${courseId}/pages-and-resources/discussion`);
      // This is an important line that ensures the spinner has been removed - and thus our main
      // content has been loaded - prior to proceeding with our expectations.
      await waitForElementToBeRemoved(screen.queryByRole('status'));

      await user.click(getByRole(container, 'checkbox', { name: 'Select Discourse' }));
      await user.click(getByRole(container, 'button', { name: 'Next' }));

      await findByRole(container, 'button', { name: 'Save' });
      await user.type(getByRole(container, 'textbox', { name: 'Consumer Key' }), 'key');
      await user.type(getByRole(container, 'textbox', { name: 'Consumer Secret' }), 'secret');
      await user.type(getByRole(container, 'textbox', { name: 'Launch URL' }), 'http://example.test');
      await user.click(getByRole(container, 'button', { name: 'Save' }));

      await waitFor(() => expect(queryByRole(container, 'dialog', { name: 'OK' })).toBeInTheDocument());
    });

    test('saves the new provider once the change is confirmed', async () => {
      axiosMock.onPost(getDiscussionsSettingsUrl(courseId)).reply(200, {
        ...generatePiazzaApiResponse(true),
        provider_type: 'discourse',
      });
      renderComponent(`/course/${courseId}/pages-and-resources/discussion/configure/discourse`);
      await waitForElementToBeRemoved(screen.queryByRole('status'));

      await user.type(getByRole(container, 'textbox', { name: 'Consumer Key' }), 'key');
      await user.type(getByRole(container, 'textbox', { name: 'Consumer Secret' }), 'secret');
      await user.type(getByRole(container, 'textbox', { name: 'Launch URL' }), 'http://example.test');
      await user.click(getByRole(container, 'button', { name: 'Save' }));

      const dialog = await findByRole(container, 'dialog', { name: 'OK' });
      expect(axiosMock.history.post.length).toBe(0);
      await user.click(getByRole(dialog, 'button', { name: 'OK' }));

      await waitFor(() => expect(axiosMock.history.post.length).toBe(1));
      expect(JSON.parse(axiosMock.history.post[0].data)).toEqual(expect.objectContaining({
        provider_type: 'discourse',
      }));
      const locationDisplay = await screen.findByTestId('location-display');
      await waitFor(() => expect(locationDisplay.textContent).toEqual(`/course/${courseId}/pages-and-resources`));
    });

    test('can cancel confirmation', async () => {
      axiosMock.onGet(`${getSiteConfig().lmsBaseUrl}/api/courses/v1/courses/${courseId}?username=abc123`).reply(
        200,
        courseDetailResponse,
      );

      renderComponent(`/course/${courseId}/pages-and-resources/discussion`);
      // This is an important line that ensures the spinner has been removed - and thus our main
      // content has been loaded - prior to proceeding with our expectations.
      await waitForElementToBeRemoved(screen.queryByRole('status'));

      const discourseBox = getByRole(container, 'checkbox', { name: 'Select Discourse' });
      expect(discourseBox).not.toBeDisabled();
      await user.click(discourseBox);

      await user.click(getByRole(container, 'button', { name: 'Next' }));

      await waitFor(() => expect(screen.queryByRole('status')).toBeNull());

      expect(await findByRole(container, 'heading', { name: 'Discourse' })).toBeInTheDocument();

      await user.type(getByRole(container, 'textbox', { name: 'Consumer Key' }), 'a');
      await user.type(getByRole(container, 'textbox', { name: 'Consumer Secret' }), 'secret');
      await user.type(getByRole(container, 'textbox', { name: 'Launch URL' }), 'http://example.test');
      await user.click(getByRole(container, 'button', { name: 'Save' }));

      await waitFor(() => expect(getByRole(container, 'dialog', { name: 'OK' })).toBeInTheDocument());
      await user.click(getByRole(container, 'button', { name: 'Cancel' }));

      expect(queryByRole(container, 'dialog', { name: 'Confirm' })).not.toBeInTheDocument();
      expect(queryByRole(container, 'dialog', { name: 'Configure discussion' })).not.toBeInTheDocument();
    });
  });

  describe('with network error fetchProviders API requests', () => {
    beforeEach(() => {
      // Expedient way of getting SUPPORT_URL into config.
      mergeAppConfig(appId, {
        SUPPORT_URL: 'http://support.edx.org',
      });

      axiosMock.onGet(getDiscussionsProvidersUrl(courseId)).networkError();
      axiosMock.onGet(getDiscussionsSettingsUrl(courseId)).networkError();
    });

    test('shows connection error alert', async () => {
      renderComponent(`/course/${courseId}/pages-and-resources/discussion`);
      // This is an important line that ensures the spinner has been removed - and thus our main
      // content has been loaded - prior to proceeding with our expectations.
      await waitForElementToBeRemoved(screen.queryByRole('status'));

      const alert = queryByRole(container, 'alert');
      expect(alert).toBeInTheDocument();
      expect(alert.textContent).toEqual(
        expect.stringContaining('We encountered a technical error when loading this page.'),
      );
      expect(alert.innerHTML).toEqual(expect.stringContaining(getAuthoringConfig().SUPPORT_URL));
      expect(ConnectionErrorAlert).toHaveBeenCalled();
    });
  });

  describe('with network error postAppConfig API requests', () => {
    beforeEach(() => {
      // Expedient way of getting SUPPORT_URL into config.
      mergeAppConfig(appId, {
        SUPPORT_URL: 'http://support.edx.org',
      });

      axiosMock.onGet(getDiscussionsProvidersUrl(courseId))
        .reply(200, generateProvidersApiResponse());
      axiosMock.onGet(getDiscussionsSettingsUrl(courseId))
        .reply(200, piazzaApiResponse);
      axiosMock.onPost(getDiscussionsSettingsUrl(courseId)).networkError();
    });

    test('shows connection error alert at top of form', async () => {
      renderComponent(`/course/${courseId}/pages-and-resources/discussion/configure/piazza`);
      // This is an important line that ensures the spinner has been removed - and thus our main
      // content has been loaded - prior to proceeding with our expectations.
      await waitForElementToBeRemoved(screen.queryByRole('status'));

      // Apply causes an async action to take place
      await user.click(queryByText(container, appMessages.saveButton.defaultMessage));
      await waitFor(() => expect(axiosMock.history.post.length).toBe(1));

      expect(queryByTestId(container, 'appConfigForm')).toBeInTheDocument();
      const alert = await findByRole(container, 'alert');
      expect(alert).toBeInTheDocument();
      expect(alert.textContent).toEqual(
        expect.stringContaining('We encountered a technical error when applying changes.'),
      );
      expect(alert.innerHTML).toEqual(expect.stringContaining(getAuthoringConfig().SUPPORT_URL));
    });
  });

  describe('with permission denied error for fetchProviders API requests', () => {
    beforeEach(() => {
      axiosMock.onGet(getDiscussionsProvidersUrl(courseId)).reply(403);
      axiosMock.onGet(getDiscussionsSettingsUrl(courseId)).reply(403);
    });

    test('shows permission denied alert', async () => {
      renderComponent(`/course/${courseId}/pages-and-resources/discussion`);
      // This is an important line that ensures the spinner has been removed - and thus our main
      // content has been loaded - prior to proceeding with our expectations.
      await waitForElementToBeRemoved(screen.queryByRole('status'));

      const alert = queryByRole(container, 'alert');
      expect(alert).toBeInTheDocument();
      expect(alert.textContent).toEqual(expect.stringContaining('You are not authorized to view this page.'));
    });
  });

  describe('with permission denied error for postAppConfig API requests', () => {
    beforeEach(() => {
      axiosMock.onGet(getDiscussionsProvidersUrl(courseId))
        .reply(200, generateProvidersApiResponse());
      axiosMock.onGet(getDiscussionsSettingsUrl(courseId)).reply(200, piazzaApiResponse);
      axiosMock.onPost(getDiscussionsSettingsUrl(courseId)).reply(403);
    });

    test('shows permission denied alert at top of form', async () => {
      renderComponent(`/course/${courseId}/pages-and-resources/discussion/configure/piazza`);
      // This is an important line that ensures the spinner has been removed - and thus our main
      // content has been loaded - prior to proceeding with our expectations.
      await waitForElementToBeRemoved(screen.queryByRole('status'));

      await user.click(getByRole(container, 'button', { name: 'Save' }));

      await waitFor(() => expect(axiosMock.history.post.length).toBe(1));

      expect(queryByTestId(container, 'appList')).not.toBeInTheDocument();
      expect(queryByTestId(container, 'appConfigForm')).not.toBeInTheDocument();

      // Confirm route is correct
      // We don't technically leave the route in this case, though the modal is hidden.
      const locationDisplay = await screen.findByTestId('location-display');
      await waitFor(() =>
        expect(locationDisplay.textContent).toEqual(
          `/course/${courseId}/pages-and-resources/discussion/configure/piazza`,
        )
      );

      const alert = await findByRole(container, 'alert');
      expect(alert).toBeInTheDocument();
      expect(alert.textContent).toEqual(expect.stringContaining('You are not authorized to view this page.'));
    });
  });
});

describe.each([
  { isAdmin: false, isAdminOnlyConfig: false },
  { isAdmin: false, isAdminOnlyConfig: true },
  { isAdmin: true, isAdminOnlyConfig: false },
  { isAdmin: true, isAdminOnlyConfig: true },
])('LTI Admin only config test', ({ isAdmin, isAdminOnlyConfig }) => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks({
      user: {
        userId: 3,
        username: 'abc123',
        administrator: isAdmin,
        roles: [],
      },
    }));
    axiosMock
      .onGet(getCourseDetailsUrl(courseId, 'abc123'))
      .reply(200, { courseId, name: 'Course Test' });
    axiosMock.onGet(getDiscussionsProvidersUrl(courseId))
      .reply(200, generateProvidersApiResponse(isAdminOnlyConfig));
    axiosMock.onGet(getDiscussionsSettingsUrl(courseId))
      .reply(200, generatePiazzaApiResponse(true));
  });

  test(`successfully advances to settings step for lti when adminOnlyConfig=${isAdminOnlyConfig} and user ${isAdmin ? 'is' : 'is not'} admin `, async () => {
    const showLTIConfig = isAdmin;
    const user = userEvent.setup();
    renderComponent(`/course/${courseId}/pages-and-resources/discussion`);

    let spinner = await screen.findByRole('status');
    await waitFor(() => {
      expect(spinner).not.toBeInTheDocument();
    });

    await user.click(screen.getByLabelText('Select Piazza'));
    await user.click(queryByText(container, messages.nextButton.defaultMessage));

    await waitFor(() => {
      spinner = screen.queryByRole('status');
      expect(spinner).not.toBeInTheDocument();
    });

    await waitFor(() => {
      if (showLTIConfig) {
        expect(queryByText(container, ltiMessages.formInstructions.defaultMessage)).toBeInTheDocument();
        expect(queryByTestId(container, 'ltiConfigFields')).toBeInTheDocument();
      } else {
        expect(queryByText(container, ltiMessages.formInstructions.defaultMessage)).not.toBeInTheDocument();
        expect(queryByTestId(container, 'ltiConfigFields')).not.toBeInTheDocument();
      }
    });

    // Only global staff can save a provider that is configured by admins only.
    const canSubmit = isAdmin || !isAdminOnlyConfig;
    if (canSubmit) {
      expect(getByRole(container, 'button', { name: 'Save' })).toBeInTheDocument();
    } else {
      expect(queryByRole(container, 'button', { name: 'Save' })).not.toBeInTheDocument();
    }
  });
});

describe.each([
  { piiSharingAllowed: false },
  { piiSharingAllowed: true },
])('PII sharing fields test', ({ piiSharingAllowed }) => {
  const enablePIISharing = false;

  beforeEach(() => {
    const username = 'abc123';
    ({ axiosMock } = initializeMocks({
      user: {
        userId: 3,
        username,
        administrator: true,
        roles: [],
      },
    }));

    axiosMock.onGet(getDiscussionsProvidersUrl(courseId))
      .reply(200, generateProvidersApiResponse(false));
    axiosMock.onGet(getDiscussionsSettingsUrl(courseId))
      .reply(200, generatePiazzaApiResponse(piiSharingAllowed));
    axiosMock
      .onGet(getCourseDetailsUrl(courseId, username))
      .reply(200, { courseId, name: 'Course Test' });
  });

  test(
    `${
      piiSharingAllowed ?
        'shows PII share username/email field when piiSharingAllowed is true'
        : 'hides PII share username/email field when piiSharingAllowed is false'
    }`,
    async () => {
      const user = userEvent.setup();
      renderComponent(`/course/${courseId}/pages-and-resources/discussion`);

      let spinner = await screen.findByRole('status');
      await waitFor(() => {
        expect(spinner).not.toBeInTheDocument();
      });

      await user.click(screen.getByLabelText('Select Piazza'));
      await user.click(screen.getByText(messages.nextButton.defaultMessage));

      await waitFor(() => {
        spinner = screen.queryByRole('status');
        expect(spinner).not.toBeInTheDocument();
      });

      if (enablePIISharing) {
        expect(queryByTestId(container, 'piiSharingFields')).toBeInTheDocument();
      } else {
        expect(queryByTestId(container, 'piiSharingFields')).not.toBeInTheDocument();
      }
    },
  );
});
