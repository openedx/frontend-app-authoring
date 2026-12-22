import { Helmet } from 'react-helmet';
import { Route, Routes, useLocation } from 'react-router-dom';
import { getSiteConfig, mergeAppConfig, mergeSiteConfig } from '@openedx/frontend-base';

import { mockWaffleFlags } from '@src/data/apiHooks.mock';
import { useUserPermissions } from '@src/authz/data/apiHooks';
import { mockGetContentLibraryV2List } from '@src/library-authoring/data/api.mocks';
import contentLibrariesListV2 from '@src/library-authoring/__mocks__/contentLibrariesListV2';
import {
  initializeMocks,
  render,
  screen,
  userEvent,
  waitFor,
  within,
} from '@src/testUtils';
import { adminConsoleRole, appId } from '@src/constants';
import studioHomeMock from './__mocks__/studioHomeMock';
import { getStudioHomeApiUrl } from './data/api';
import { mockGetStudioHomeLibraries } from './data/api.mocks';
import messages from './messages';
import tabMessages from './tabs-section/messages';
import { LibrariesPage } from '.';

jest.mock('@src/authz/data/apiHooks', () => ({
  useUserPermissions: jest.fn(),
}));

let axiosMock;

/** Answer the Studio Home data request with the mock, plus these overrides */
const mockStudioHomeData = (overrides: Record<string, unknown> = {}) => {
  axiosMock.onGet(getStudioHomeApiUrl()).reply(200, { ...studioHomeMock, ...overrides });
};

const LocationDisplay = () => {
  const location = useLocation();
  return <div data-testid="location-display">{`${location.pathname}${location.search}`}</div>;
};

/** The Libraries page at `/libraries`, next to a stand-in for the Courses page at `/home`. */
const renderComponent = (initialEntry = '/libraries') =>
  render(
    <>
      <Routes>
        <Route path="/home" element="Courses page" />
        <Route path="/libraries" element={<LibrariesPage />} />
        <Route path="/libraries-v1/migrate" element="Legacy libraries migration" />
      </Routes>
      <LocationDisplay />
    </>,
    { routerProps: { initialEntries: [initialEntry] } },
  );

/** Helper function to get the page's sub-header in the rendered HTML, once the page has loaded */
async function getHeaderElement(): Promise<HTMLElement> {
  const header = await screen.findByRole('banner');
  expect(header.tagName).toEqual('HEADER');
  return header;
}

describe('<LibrariesPage />', () => {
  beforeEach(() => {
    const mocks = initializeMocks();
    axiosMock = mocks.axiosMock;
    mockStudioHomeData();
    mockGetContentLibraryV2List.applyMock();
    jest.mocked(useUserPermissions).mockReturnValue({
      isLoading: false,
      data: { canViewCourseTeam: true, canViewLibraryTeam: true },
    } as unknown as ReturnType<typeof useUserPermissions>);
  });

  it('renders its heading in the sub-header block', async () => {
    renderComponent();
    const header = await getHeaderElement();
    expect(within(header).getByRole('heading', { name: 'Libraries' })).toBeInTheDocument();
    // The block the Playwright suite waits for.
    expect(header.closest('.studio-home-sub-header')).not.toBeNull();
  });

  it('sets the document title', async () => {
    renderComponent();
    await getHeaderElement();
    await waitFor(() => expect(Helmet.peek().title).toEqual(`Libraries | ${getSiteConfig().siteName}`));
  });

  it('renders one main landmark', async () => {
    renderComponent();
    await getHeaderElement();
    expect(document.querySelectorAll('main')).toHaveLength(1);
  });

  it('has no tabs: the header has them', async () => {
    renderComponent();
    await screen.findByText('Showing 2 of 2');
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.queryByText(tabMessages.coursesTabTitle.defaultMessage)).not.toBeInTheDocument();
    expect(screen.queryByText(tabMessages.taxonomiesTabTitle.defaultMessage)).not.toBeInTheDocument();
  });

  it('does not link to the Admin Console: the header has an Admin tab for that', async () => {
    // Everything that used to show the "Roles and permissions" button on Studio home.
    mergeAppConfig(appId, { ADMIN_CONSOLE_URL: 'https://admin-console.example.com' });
    mergeSiteConfig({ externalRoutes: [{ role: adminConsoleRole, url: 'https://admin-console.example.com/authz' }] });
    mockWaffleFlags({ enableAuthzCourseAuthoring: true });

    renderComponent();
    const header = await getHeaderElement();
    await screen.findByText('Showing 2 of 2');
    expect(within(header).queryByRole('link', { name: 'Roles and permissions' })).not.toBeInTheDocument();
    expect(document.querySelector('a[href*="admin-console.example.com"]')).toBeNull();
  });

  it('does not offer to create a course: the Courses page does', async () => {
    renderComponent();
    const header = await getHeaderElement();
    expect(within(header).queryByRole('button', { name: messages.addNewCourseBtnText.defaultMessage }))
      .not.toBeInTheDocument();
  });

  it('should render specific v2 library details', async () => {
    renderComponent();

    await screen.findByText('Showing 2 of 2');

    expect(screen.getByText(contentLibrariesListV2.results[0].title)).toBeVisible();
    expect(screen.getByText(
      `${contentLibrariesListV2.results[0].org} / ${contentLibrariesListV2.results[0].slug}`,
    )).toBeVisible();

    expect(screen.getByText(contentLibrariesListV2.results[1].title)).toBeVisible();
    expect(screen.getByText(
      `${contentLibrariesListV2.results[1].org} / ${contentLibrariesListV2.results[1].slug}`,
    )).toBeVisible();
  });

  it('should show a "not found" message if no v2 libraries were loaded', async () => {
    mockGetContentLibraryV2List.applyMockEmpty();
    renderComponent();

    expect(
      await screen.findByText(
        tabMessages.librariesV2TabLibraryNotFoundAlertMessage.defaultMessage,
      ),
    ).toBeVisible();
  });

  it('should render v2 libraries fetch failure alert', async () => {
    mockGetContentLibraryV2List.applyMockError();
    renderComponent();

    expect(
      await screen.findByText(
        tabMessages.librariesTabErrorMessage.defaultMessage,
      ),
    ).toBeVisible();
  });

  it('should render a link to the library authoring page when libraries-v2 enabled', async () => {
    renderComponent();
    const header = await getHeaderElement();
    const createNewLibraryButton = within(header).getByRole('link', { name: 'New library' });
    expect(createNewLibraryButton).toHaveAttribute('href', '/library/create');
  });

  it('does not render new library button when showNewLibraryV2Button is False', async () => {
    mockStudioHomeData({ showNewLibraryV2Button: false });
    renderComponent();
    await getHeaderElement();
    expect(screen.queryByRole('link', { name: 'New library' })).not.toBeInTheDocument();
  });

  it('should render fetch error', async () => {
    axiosMock.onGet(getStudioHomeApiUrl()).reply(404);
    renderComponent();
    expect(await screen.findByText('Failed to load Studio home. Please try again later.')).toBeInTheDocument();
    expect(screen.getByTestId('location-display')).toHaveTextContent('/libraries');
  });

  it('should show verify email layout if user inactive', async () => {
    mockStudioHomeData({ userIsActive: false });
    renderComponent();
    await screen.findByText('Thanks for signing up, abc123!', { exact: false });
    expect(screen.queryByRole('link', { name: 'New library' })).not.toBeInTheDocument();
  });

  it('shows the spinner before the query is complete', async () => {
    axiosMock.onGet(getStudioHomeApiUrl()).reply(() => new Promise(() => {}));
    renderComponent();
    const spinner = screen.getByRole('status');
    expect(spinner.textContent).toEqual('Loading...');
  });

  describe('with libraries turned off', () => {
    beforeEach(() => {
      mockStudioHomeData({ librariesV2Enabled: false });
    });

    it('sends the user to the Courses page, which is what it showed then, in place of it in the history', async () => {
      renderComponent('/libraries?org=edX');
      expect(await screen.findByText('Courses page')).toBeInTheDocument();
      expect(screen.getByTestId('location-display')).toHaveTextContent('/home?org=edX');
      expect(screen.queryByRole('link', { name: 'New library' })).not.toBeInTheDocument();
    });
  });

  describe('legacy libraries', () => {
    it('offers to migrate the legacy libraries while some are not migrated', async () => {
      mockGetStudioHomeLibraries.applyMock();
      const user = userEvent.setup();
      renderComponent();

      const review = await screen.findByRole('button', { name: tabMessages.alertReviewButton.defaultMessage });
      expect(screen.getByText(tabMessages.alertTitle.defaultMessage)).toBeInTheDocument();
      await user.click(review);

      expect(await screen.findByText('Legacy libraries migration')).toBeInTheDocument();
      expect(screen.getByTestId('location-display')).toHaveTextContent('/libraries-v1/migrate');
    });

    it('only welcomes the user when no legacy library is left to migrate', async () => {
      mockGetStudioHomeLibraries.applyMockEmpty();
      renderComponent();

      await screen.findByText(/Welcome to the new Content Libraries experience!/);
      expect(screen.queryByRole('button', { name: tabMessages.alertReviewButton.defaultMessage }))
        .not.toBeInTheDocument();
    });

    it('shows no call-out when the legacy libraries cannot be loaded', async () => {
      mockGetStudioHomeLibraries.applyMockError();
      renderComponent();

      await screen.findByText('Showing 2 of 2');
      expect(screen.queryByText(/Welcome to the new Content Libraries experience!/)).not.toBeInTheDocument();
    });
  });
});
