/* eslint-disable react/jsx-no-constructed-context-values */
import {
  render,
  screen,
  within,
  waitFor,
  initializeMocks,
  userEvent,
} from '@src/testUtils';
import { breakpoints } from '@openedx/paragon';
import { Context as ResponsiveContext } from 'react-responsive';

import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import PagesAndResourcesProvider from '@src/pages-and-resources/PagesAndResourcesProvider';
import { getDiscussionsProvidersUrl, getDiscussionsSettingsUrl } from '../data/api';
import DiscussionsProvider from '../DiscussionsProvider';
import {
  generateProvidersApiResponse,
  piazzaApiResponse,
  legacyApiResponse,
} from '../factories/mockApiResponses';
import AppList from './AppList';
import messages from './messages';

const courseId = 'course-v1:edX+TestX+Test_Course';
// The providers in generateProvidersApiResponse(): legacy, openedx, piazza and discourse.
const appCount = 4;
let axiosMock;

const mockApi = (mockResponse, provider) => {
  axiosMock.onGet(getDiscussionsProvidersUrl(courseId))
    .reply(200, generateProvidersApiResponse(false, provider));
  axiosMock.onGet(getDiscussionsSettingsUrl(courseId)).reply(200, mockResponse);
};

function renderComponent(screenWidth = breakpoints.extraLarge.minWidth) {
  return render(
    <CourseAuthoringProvider courseId={courseId}>
      <PagesAndResourcesProvider courseId={courseId}>
        <DiscussionsProvider courseId={courseId} path={`/course/${courseId}/pages-and-resources/discussion`}>
          <ResponsiveContext.Provider value={{ width: screenWidth }}>
            <AppList />
          </ResponsiveContext.Provider>
        </DiscussionsProvider>
      </PagesAndResourcesProvider>
    </CourseAuthoringProvider>,
  );
}

describe('AppList', () => {
  describe('AppList for Admin role', () => {
    beforeEach(() => {
      ({ axiosMock } = initializeMocks());
      mockApi(piazzaApiResponse);
    });

    test('Successfully shows the disable toggle state of the hide discussion tab by default.', async () => {
      renderComponent();

      expect(await screen.findByTestId('hide-discussion')).not.toBeChecked();
    });

    test('hides the discussion tab once the user confirms', async () => {
      const user = userEvent.setup();
      axiosMock.onPost(getDiscussionsSettingsUrl(courseId)).reply(200, { ...piazzaApiResponse, enabled: false });
      renderComponent();

      await user.click(await screen.findByTestId('hide-discussion'));
      const dialog = await screen.findByRole('dialog', { name: messages.hideDiscussionTabTitle.defaultMessage });

      // Once saved, the settings are loaded again and show the tab as hidden.
      axiosMock.onGet(getDiscussionsSettingsUrl(courseId)).reply(200, { ...piazzaApiResponse, enabled: false });
      await user.click(within(dialog).getByRole('button', { name: messages.hideDiscussionOkButton.defaultMessage }));

      await waitFor(() => expect(axiosMock.history.post.length).toBe(1));
      expect(JSON.parse(axiosMock.history.post[0].data)).toEqual(expect.objectContaining({
        enabled: false,
        posting_restrictions: 'enabled',
        provider_type: 'piazza',
      }));
      await waitFor(() => expect(screen.getByTestId('hide-discussion')).toBeChecked());
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    test('keeps the discussion tab shown if the user cancels', async () => {
      const user = userEvent.setup();
      renderComponent();

      await user.click(await screen.findByTestId('hide-discussion'));
      const dialog = await screen.findByRole('dialog', { name: messages.hideDiscussionTabTitle.defaultMessage });
      await user.click(
        within(dialog).getByRole('button', { name: messages.hideDiscussionCancelButton.defaultMessage }),
      );

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(screen.getByTestId('hide-discussion')).not.toBeChecked();
      expect(axiosMock.history.post.length).toBe(0);
    });

    test('display a card for each available app', async () => {
      renderComponent();

      await waitFor(() => expect(screen.queryAllByRole('radio')).toHaveLength(appCount));
    });

    test('displays the FeaturesTable at desktop sizes', async () => {
      renderComponent();
      await waitFor(() => expect(screen.queryByRole('table')).toBeInTheDocument());
    });

    test('hides the FeaturesTable at mobile sizes', async () => {
      renderComponent(breakpoints.extraSmall.maxWidth);
      await screen.findAllByRole('radio');
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });

    test('hides the FeaturesList at desktop sizes', async () => {
      renderComponent();
      await screen.findAllByRole('radio');
      expect(screen.queryByText(messages['supportedFeatureList-mobile-show'].defaultMessage)).not.toBeInTheDocument();
    });

    test('displays the FeaturesList at mobile sizes', async () => {
      renderComponent(breakpoints.extraSmall.maxWidth);

      await waitFor(() =>
        expect(screen.queryAllByText(messages['supportedFeatureList-mobile-show'].defaultMessage))
          .toHaveLength(appCount)
      );
    });

    test('selects the provider in use by default', async () => {
      renderComponent();

      const selectedCard = await screen.findByRole('radio', { checked: true });
      expect(within(selectedCard).getByLabelText('Select Piazza')).toBeInTheDocument();
    });

    test('selects an app when it is clicked', async () => {
      const user = userEvent.setup();
      renderComponent();

      await user.click(await screen.findByLabelText('Select Discourse'));
      const clickedCard = screen.getByRole('radio', { checked: true });
      expect(within(clickedCard).queryByLabelText('Select Discourse')).toBeInTheDocument();
    });

    test('shows a message when there are no apps', async () => {
      axiosMock.onGet(getDiscussionsProvidersUrl(courseId)).reply(200, {
        active: 'legacy',
        features: [],
        available: {},
      });
      renderComponent();

      expect(await screen.findByText(messages.noApps.defaultMessage)).toBeInTheDocument();
    });
  });

  describe('AppList for Non Admin role', () => {
    beforeEach(() => {
      ({ axiosMock } = initializeMocks({
        user: {
          userId: 3,
          username: 'abc123',
          administrator: false,
          roles: [],
        },
      }));
      mockApi(legacyApiResponse, 'legacy');
    });

    test('does not display two edx providers card for non admin role', async () => {
      renderComponent();
      await waitFor(() => expect(screen.queryAllByRole('radio')).toHaveLength(appCount - 1));
    });
  });
});
