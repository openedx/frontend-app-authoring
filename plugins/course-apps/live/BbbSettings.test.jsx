import {
  render,
  queryByTestId,
  getByRole,
  getAllByRole,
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
let container;
const liveSettingsUrl = `/course/${courseId}/pages-and-resources/live/settings`;

// Modal creates a portal. Overriding ReactDOM.createPortal allows portals to be tested in jest.
ReactDOM.createPortal = jest.fn(node => node);

const renderComponent = () => {
  const wrapper = render(
    <CourseAuthoringProvider courseId={courseId}>
      <PagesAndResourcesProvider courseId={courseId}>
        <LiveSettings onClose={() => {}} />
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
};

const mockLiveApi = ({
  usernameSharing = false,
  emailSharing = false,
  enabled = true,
  piiSharingAllowed = true,
  isFreeTier = false,
}) => {
  axiosMock.onGet(getLiveProvidersUrl(courseId)).reply(
    200,
    configurationProviders(emailSharing, usernameSharing, 'big_blue_button', isFreeTier),
  );
  axiosMock.onGet(getLiveConfigurationUrl(courseId)).reply(
    200,
    generateLiveConfigurationApiResponse(enabled, piiSharingAllowed, 'bigBlueButton', isFreeTier),
  );
};

describe('BBB Settings', () => {
  beforeEach(async () => {
    const mocks = initializeMocks();
    axiosMock = mocks.axiosMock;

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

  test('Plan dropdown to be visible and enabled in UI', async () => {
    mockLiveApi({ emailSharing: true });
    renderComponent();

    const spinner = getByRole(container, 'status');
    await waitForElementToBeRemoved(spinner);

    expect(queryByTestId(container, 'plansDropDown')).toBeInTheDocument();
    expect(container.querySelector('select[name="tierType"]')).not.toBeDisabled();
  });

  test.each([[true, 3], [false, 2]])(
    'Plan dropdown should display correct number of options',
    async (isFreeTier, noOfOptions) => {
      mockLiveApi({ emailSharing: true, isFreeTier });
      renderComponent();
      const spinner = getByRole(container, 'status');
      await waitForElementToBeRemoved(spinner);
      const dropDown = queryByTestId(container, 'plansDropDown');
      expect(getAllByRole(dropDown, 'option').length).toBe(noOfOptions);
    },
  );

  test(
    'Connect to support and PII sharing message is visible and plans selection is disabled, When pii sharing is disabled',
    async () => {
      mockLiveApi({ piiSharingAllowed: false });
      renderComponent();
      const spinner = getByRole(container, 'status');
      await waitForElementToBeRemoved(spinner);
      const requestPiiText = queryByTestId(container, 'request-pii-sharing');
      const helpRequestPiiText = queryByTestId(container, 'help-request-pii-sharing');
      expect(requestPiiText).toHaveTextContent(
        messages.requestPiiSharingEnableForBbb.defaultMessage.replaceAll('{provider}', 'BigBlueButton'),
      );
      expect(helpRequestPiiText).toHaveTextContent(messages.piiSharingEnableHelpTextBbb.defaultMessage);
      expect(container.querySelector('select[name="tierType"]')).toBeDisabled();
    },
  );

  test('free plans message is visible when free plan is selected', async () => {
    const user = userEvent.setup();
    mockLiveApi({ emailSharing: true, isFreeTier: true });
    renderComponent();
    const spinner = getByRole(container, 'status');
    await waitForElementToBeRemoved(spinner);
    const dropDown = container.querySelector('select[name="tierType"]');
    await user.selectOptions(
      dropDown,
      getByRole(dropDown, 'option', { name: 'Free' }),
    );
    expect(queryByTestId(container, 'free-plan-message')).toBeInTheDocument();
    expect(queryByTestId(container, 'free-plan-message')).toHaveTextContent(messages.freePlanMessage.defaultMessage);
  });

  test.each([
    [true, 'Free'],
    [false, 'Commercial/self-hosted'],
  ])('shows the saved plan (free tier: %s)', async (freeTier, plan) => {
    mockLiveApi({ emailSharing: true, isFreeTier: true });
    axiosMock.onGet(getLiveConfigurationUrl(courseId)).reply(200, {
      ...generateLiveConfigurationApiResponse(true, true),
      provider_type: 'big_blue_button',
      free_tier: freeTier,
    });
    renderComponent();
    const spinner = getByRole(container, 'status');
    await waitForElementToBeRemoved(spinner);
    expect(container.querySelector('select[name="tierType"]')).toHaveValue(plan);
  });
});
