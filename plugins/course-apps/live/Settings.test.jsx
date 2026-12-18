import {
  render,
  act,
  fireEvent,
  waitFor,
  screen,
  within,
  queryByRole,
  queryByTestId,
  queryByText,
  getByRole,
  waitForElementToBeRemoved,
  initializeMocks,
} from 'CourseAuthoring/testUtils';

import ReactDOM from 'react-dom';
import userEvent from '@testing-library/user-event';
import PagesAndResourcesProvider from 'CourseAuthoring/pages-and-resources/PagesAndResourcesProvider';

import { CourseAuthoringProvider } from 'CourseAuthoring/CourseAuthoringContext';
import { getCourseAppsApiUrl, getCourseDetailsUrl } from 'CourseAuthoring/data/api';
import LiveSettings from './Settings';
import {
  generateLiveConfigurationApiResponse,
  courseId,
  configurationProviders,
} from './factories/mockApiResponses';

import { getLiveConfigurationUrl, getLiveProvidersUrl } from './data/api';
import messages from './messages';

let axiosMock;
let queryClient;
let container;
let onClose;
const liveSettingsUrl = `/course/${courseId}/pages-and-resources/live/settings`;

// Modal creates a portal. Overriding ReactDOM.createPortal allows portals to be tested in jest.
ReactDOM.createPortal = jest.fn(node => node);
// jsdom doesn't implement scrollIntoView; AppSettingsModal calls it when showing a save error.
window.HTMLElement.prototype.scrollIntoView = jest.fn();

const renderComponent = () => {
  const wrapper = render(
    <CourseAuthoringProvider courseId={courseId}>
      <PagesAndResourcesProvider courseId={courseId}>
        <LiveSettings onClose={onClose} />
      </PagesAndResourcesProvider>
    </CourseAuthoringProvider>,
    {
      path: liveSettingsUrl,
      routerProps: {
        initialEntries: [liveSettingsUrl],
      },
      params: {
        courseId,
      },
    },
  );
  container = wrapper.container;
  return wrapper;
};

const mockLiveApi = ({
  usernameSharing = false,
  emailSharing = false,
  enabled = true,
  piiSharingAllowed = true,
}) => {
  axiosMock.onGet(getLiveProvidersUrl(courseId)).reply(200, configurationProviders(emailSharing, usernameSharing));
  axiosMock.onGet(getLiveConfigurationUrl(courseId)).reply(
    200,
    generateLiveConfigurationApiResponse(enabled, piiSharingAllowed),
  );
};

describe('LiveSettings', () => {
  beforeEach(async () => {
    const mocks = initializeMocks();
    axiosMock = mocks.axiosMock;
    queryClient = mocks.queryClient;
    onClose = jest.fn();

    axiosMock.onGet(getCourseDetailsUrl(courseId, 'abc123')).reply(200, {
      courseId,
      name: 'Course Test',
      start: Date(),
    });
    axiosMock.onGet(`${getCourseAppsApiUrl()}/${courseId}`).reply(200, [
      {
        id: 'live',
        enabled: true,
        name: 'Live',
        description: 'Enable in-platform video conferencing by configuring live',
        allowed_operations: {
          enable: true,
          configure: true,
        },
        documentation_links: {},
      },
    ]);
  });

  test('Live Configuration modal is visible', async () => {
    mockLiveApi({});
    renderComponent();
    expect(queryByRole(container, 'dialog')).toBeVisible();
  });

  test('Displays "Configure Live" heading', async () => {
    mockLiveApi({});
    renderComponent();
    const headingElement = queryByTestId(container, 'modal-title');
    expect(headingElement).toHaveTextContent(messages.heading.defaultMessage);
  });

  test('Displays title, helper text and badge when live configuration button is enabled', async () => {
    mockLiveApi({ enabled: true });
    renderComponent();

    await waitFor(() => expect(container.querySelector('label[for="enable-live-toggle"]')).not.toBeNull());
    const label = container.querySelector('label[for="enable-live-toggle"]');
    const helperText = container.querySelector('#enable-live-toggleHelpText');
    const enableBadge = queryByTestId(container, 'enable-badge');

    expect(label).toHaveTextContent(messages.enableLiveLabel.defaultMessage);
    expect(enableBadge).toHaveTextContent('Enabled');
    expect(helperText).toHaveTextContent(messages.enableLiveHelp.defaultMessage);
  });

  test('Displays title, helper text and hides badge when live configuration button is disabled', async () => {
    mockLiveApi({ enabled: false, piiSharingAllowed: false });
    renderComponent();

    await waitFor(() => expect(container.querySelector('label[for="enable-live-toggle"]')).not.toBeNull());
    const label = container.querySelector('label[for="enable-live-toggle"]');
    const helperText = container.querySelector('#enable-live-toggleHelpText');

    expect(label).toHaveTextContent('Live');
    expect(label.firstChild).not.toHaveTextContent('Enabled');
    expect(helperText).toHaveTextContent(messages.enableLiveHelp.defaultMessage);
  });

  test('Displays provider heading, helper text and all providers', async () => {
    mockLiveApi({
      enabled: true,
      piiSharingAllowed: true,
      usernameSharing: false,
      emailSharing: true,
    });
    renderComponent();

    const spinner = getByRole(container, 'status');
    await waitForElementToBeRemoved(spinner);
    const providers = queryByRole(container, 'group');
    const helperText = queryByTestId(container, 'helper-text');

    expect(providers.childElementCount).toBe(2);
    expect(providers).toHaveTextContent('Zoom');
    expect(providers).toHaveTextContent('BigBlueButton');
    expect(helperText).toHaveTextContent(
      messages.providerHelperText.defaultMessage.replace('{providerName}', 'Zoom'),
    );
  });

  test('Unable to save error should be shown on submission if a field is empty', async () => {
    mockLiveApi({ emailSharing: false, piiSharingAllowed: false });
    renderComponent();

    const spinner = getByRole(container, 'status');
    await waitForElementToBeRemoved(spinner);

    const saveButton = queryByText(container, 'Save');

    await waitFor(async () => {
      await act(async () => fireEvent.click(saveButton));
      expect(queryByRole(container, 'alert')).toBeVisible();
    });
  });

  test.each([
    ['providers', getLiveProvidersUrl],
    ['configuration', getLiveConfigurationUrl],
  ])('Shows an error and no form when the %s fail to load', async (_name, getFailingUrl) => {
    mockLiveApi({});
    axiosMock.onGet(getFailingUrl(courseId)).reply(500);
    renderComponent();

    const errorAlert = await screen.findByRole('alert');
    expect(within(errorAlert).getByText(/We encountered a technical error when loading this page/)).toBeVisible();
    expect(container.querySelector('input[name="consumerKey"]')).not.toBeInTheDocument();
    expect(screen.queryByText('Save')).not.toBeInTheDocument();
  });

  test('Saves the settings and closes the modal', async () => {
    const user = userEvent.setup();
    mockLiveApi({ emailSharing: true });
    axiosMock.onPost(getLiveConfigurationUrl(courseId)).reply(200, generateLiveConfigurationApiResponse(true, true));
    renderComponent();

    const consumerKey = await screen.findByDisplayValue('consumer_key');
    await user.clear(consumerKey);
    await user.type(consumerKey, 'new_key');
    await user.click(screen.getByText('Save'));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(axiosMock.history.post).toHaveLength(1);
    expect(JSON.parse(axiosMock.history.post[0].data)).toEqual({
      enabled: true,
      lti_configuration: {
        lti_1p1_client_key: 'new_key',
        lti_1p1_client_secret: 'secret_key',
        lti_1p1_launch_url: 'https://launch-url.com',
        lti_config: {
          additional_parameters: {
            custom_instructor_email: 'launch@email.com',
          },
        },
        version: 'lti_1p1',
      },
      provider_type: 'zoom',
      pii_sharing_allowed: true,
      free_tier: false,
    });
  });

  test('Shows an error and keeps the modal open when saving fails', async () => {
    const user = userEvent.setup();
    mockLiveApi({ emailSharing: true });
    axiosMock.onPost(getLiveConfigurationUrl(courseId)).reply(500);
    renderComponent();

    await screen.findByDisplayValue('consumer_key');
    await user.click(screen.getByText('Save'));

    expect(await screen.findByText('We couldn\'t apply your changes.')).toBeVisible();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByDisplayValue('consumer_key')).toBeInTheDocument();
  });

  test('Loads the settings again every time the modal is opened', async () => {
    // Like the app, where queries stay fresh for an hour.
    queryClient.setDefaultOptions({ queries: { retry: false, staleTime: 60 * 60_000 } });
    mockLiveApi({ enabled: true });
    const { unmount } = renderComponent();
    await screen.findByDisplayValue('consumer_key');
    expect(screen.getByTestId('enable-badge')).toHaveTextContent('Enabled');
    unmount();
    // Let the cache drop the queries the closed modal no longer uses, as it does between closing and
    // opening the modal again in the app.
    await act(() =>
      new Promise((resolve) => {
        setTimeout(resolve, 0);
      })
    );

    // Live can be turned off from another tab, or by another user.
    mockLiveApi({ enabled: false });
    renderComponent();

    await screen.findByDisplayValue('consumer_key');
    expect(screen.queryByTestId('enable-badge')).not.toBeInTheDocument();
    expect(axiosMock.history.get.filter(({ url }) => url === getLiveConfigurationUrl(courseId))).toHaveLength(2);
    expect(axiosMock.history.get.filter(({ url }) => url === getLiveProvidersUrl(courseId))).toHaveLength(2);
  });

  test('Keeps unsaved values when switching provider and back', async () => {
    const user = userEvent.setup();
    mockLiveApi({ emailSharing: true });
    renderComponent();

    const consumerKey = await screen.findByDisplayValue('consumer_key');
    await user.clear(consumerKey);
    await user.type(consumerKey, 'edited_key');

    await user.click(screen.getByRole('button', { name: 'BigBlueButton' }));
    expect(await screen.findByTestId('plansDropDown')).toBeInTheDocument();
    expect(screen.queryByDisplayValue('edited_key')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Zoom' }));
    expect(await screen.findByDisplayValue('edited_key')).toBeInTheDocument();
    expect(screen.getByDisplayValue('https://launch-url.com')).toBeInTheDocument();
  });
});
