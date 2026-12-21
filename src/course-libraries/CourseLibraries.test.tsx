import fetchMock from 'fetch-mock-jest';
import { Helmet } from 'react-helmet';
import { getSiteConfig } from '@openedx/frontend-base';

import userEvent from '@testing-library/user-event';
import MockAdapter from 'axios-mock-adapter/types';
import { QueryClient } from '@tanstack/react-query';
import {
  act,
  defaultUser,
  initializeMocks,
  render,
  screen,
  waitFor,
  within,
} from '@src/testUtils';
import { mockContentSearchConfig } from '@src/search-manager/data/api.mock';
import { type ToastActionData } from '@src/generic/toast-context';
import { libraryBlockChangesUrl } from '@src/course-unit/data/api';
import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import { validateUserPermissions } from '@src/authz/data/api';
import { mockWaffleFlags } from '@src/data/apiHooks.mock';
import { authoringKey } from '@src/queryClient';
import { getCourseDetailsUrl } from '@src/data/api';
import { CourseLibraries } from './CourseLibraries';
import messages from './messages';
import {
  mockGetEntityLinks,
  mockGetEntityLinksSummaryByDownstreamContext,
  mockFetchIndexDocuments,
  mockUseLibBlockMetadata,
} from './data/api.mocks';
import * as api from './data/api';
import { invalidateLinksQuery } from './data/apiHooks';

mockContentSearchConfig.applyMock();
mockGetEntityLinks.applyMock();
mockGetEntityLinksSummaryByDownstreamContext.applyMock();
mockUseLibBlockMetadata.applyMock();

const mockSearchParamsGet = jest.fn();
let axiosMock: MockAdapter;
let mockShowToast: (message: string, action?: ToastActionData) => void;
let queryClient: QueryClient;
let validateUserPermissionsMock: jest.SpiedFunction<typeof validateUserPermissions>;
let mockLibrariesV2Enabled = true;

jest.mock('@src/studio-home/hooks', () => ({
  useStudioHome: () => ({
    isLoadingPage: false,
    isFailedLoadingPage: false,
    librariesV2Enabled: mockLibrariesV2Enabled,
  }),
}));

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'), // use actual for all non-hook parts
  useSearchParams: () => [{
    get: mockSearchParamsGet,
    getAll: () => [],
  }],
}));

const mockPermissions = (overrides = {}) =>
  validateUserPermissionsMock.mockResolvedValue({
    canViewLibraryUpdates: true,
    canManageLibraryUpdates: true,
    'lib:OpenedX:CSPROB': true,
    'lib:OpenedX:CSPROB2': true,
    'lib:OpenedX:CSPROB3': true,
    ...overrides,
  });

beforeEach(() => {
  mockLibrariesV2Enabled = true;
});

describe('<CourseLibraries />', () => {
  beforeEach(() => {
    const mocks = initializeMocks();
    axiosMock = mocks.axiosMock;
    validateUserPermissionsMock = mocks.validateUserPermissionsMock;
    fetchMock.mockReset();
    mockFetchIndexDocuments.applyMock();
    localStorage.clear();
    mockSearchParamsGet.mockReturnValue('all');
    mockWaffleFlags({ enableAuthzCourseAuthoring: true });
    mockPermissions();
  });

  const renderCourseLibrariesPage = async (courseKey?: string) => {
    const courseId = courseKey || mockGetEntityLinks.courseKey;
    render(
      <CourseAuthoringProvider courseId={courseId}>
        <CourseLibraries />
      </CourseAuthoringProvider>,
    );
  };

  it('shows the spinner before the query is complete', async () => {
    // This mock will never return data (it loads forever):
    await renderCourseLibrariesPage(mockGetEntityLinksSummaryByDownstreamContext.courseKeyLoading);
    const spinner = await screen.findByRole('status');
    expect(spinner.textContent).toEqual('Loading...');
  });

  it('sets the page title', async () => {
    const courseId = mockGetEntityLinks.courseKey;
    axiosMock
      .onGet(getCourseDetailsUrl(courseId, defaultUser.username))
      .reply(200, { course_id: courseId, name: 'Demo course' });
    await renderCourseLibrariesPage(courseId);

    await waitFor(() => {
      expect(Helmet.peek().title).toEqual(
        `${messages.headingTitle.defaultMessage} | Demo course | ${getSiteConfig().siteName}`,
      );
    });
  });

  describe('has one main landmark', () => {
    it('when loaded', async () => {
      await renderCourseLibrariesPage();
      const tabs = await screen.findByRole('tablist');
      expect(screen.getAllByRole('main')).toHaveLength(1);
      expect(screen.getByRole('main')).toContainElement(tabs);
    });

    it('while permissions are loading', async () => {
      validateUserPermissionsMock.mockReturnValue(new Promise(() => {}));
      await renderCourseLibrariesPage();
      const spinner = await screen.findByRole('status');
      expect(screen.getAllByRole('main')).toHaveLength(1);
      expect(screen.getByRole('main')).toContainElement(spinner);
    });

    it('when the user may not view library updates', async () => {
      mockPermissions({ canViewLibraryUpdates: false });
      await renderCourseLibrariesPage();
      const alert = await screen.findByTestId('permissionDeniedAlert');
      expect(screen.getAllByRole('main')).toHaveLength(1);
      expect(screen.getByRole('main')).toContainElement(alert);
    });

    it('when libraries v2 are disabled', async () => {
      mockLibrariesV2Enabled = false;
      await renderCourseLibrariesPage();
      const alert = await screen.findByText(messages.librariesV2DisabledError.defaultMessage);
      expect(screen.getAllByRole('main')).toHaveLength(1);
      expect(screen.getByRole('main')).toContainElement(alert);
    });
  });

  it('shows empty state when no links are present', async () => {
    await renderCourseLibrariesPage(mockGetEntityLinks.courseKeyEmpty);
    const emptyMsg = await screen.findByText('This course does not use any content from libraries.');
    expect(emptyMsg).toBeInTheDocument();
  });

  it('shows PermissionDeniedAlert when user lacks view library updates permission', async () => {
    mockPermissions({ canViewLibraryUpdates: false });
    await renderCourseLibrariesPage();
    expect(await screen.findByTestId('permissionDeniedAlert')).toBeInTheDocument();
    expect(screen.queryByText('Libraries')).not.toBeInTheDocument();
  });

  it('shows a loading spinner while permissions are loading', async () => {
    // The permissions request never resolves, so they stay loading.
    validateUserPermissionsMock.mockReturnValue(new Promise(() => {}));
    await renderCourseLibrariesPage();
    expect(await screen.findByRole('status')).toBeInTheDocument();
    expect(screen.queryByTestId('permissionDeniedAlert')).not.toBeInTheDocument();
    expect(screen.queryByText('Libraries')).not.toBeInTheDocument();
  });

  it('shows alert when out of sync components are present', async () => {
    const user = userEvent.setup();
    await renderCourseLibrariesPage(mockGetEntityLinks.courseKey);
    const allTab = await screen.findByRole('tab', { name: 'Libraries' });
    const reviewTab = await screen.findByRole('tab', { name: 'Review Content Updates 7' });
    // review tab should be open by default as outOfSyncCount is greater than 0
    expect(reviewTab).toHaveAttribute('aria-selected', 'true');

    await user.click(allTab);
    const alert = await screen.findByRole('alert');
    expect(
      await within(alert).findByText(
        '7 library components are out of sync. Review updates to accept or ignore changes',
      ),
    ).toBeInTheDocument();
    expect(allTab).toHaveAttribute('aria-selected', 'true');

    const reviewBtn = await screen.findByRole('button', { name: 'Review' });
    await user.click(reviewBtn);

    expect(allTab).toHaveAttribute('aria-selected', 'false');
    expect(await screen.findByRole('tab', { name: 'Review Content Updates 7' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(alert).not.toBeInTheDocument();
  });

  it('hide alert on dismiss', async () => {
    const user = userEvent.setup();
    await renderCourseLibrariesPage(mockGetEntityLinks.courseKey);
    const reviewTab = await screen.findByRole('tab', { name: 'Review Content Updates 7' });
    // review tab should be open by default as outOfSyncCount is greater than 0
    expect(reviewTab).toHaveAttribute('aria-selected', 'true');
    const allTab = await screen.findByRole('tab', { name: 'Libraries' });
    await user.click(allTab);
    expect(allTab).toHaveAttribute('aria-selected', 'true');

    const alert = await screen.findByRole('alert');
    expect(
      await within(alert).findByText(
        '7 library components are out of sync. Review updates to accept or ignore changes',
      ),
    ).toBeInTheDocument();
    const dismissBtn = await screen.findByRole('button', { name: 'Dismiss' });
    await user.click(dismissBtn);
    expect(allTab).toHaveAttribute('aria-selected', 'true');
    await waitFor(() => expect(alert).not.toBeInTheDocument());
    // review updates button
    const reviewActionBtn = await screen.findByRole('button', { name: 'Review Updates' });
    await user.click(reviewActionBtn);
    expect(await screen.findByRole('tab', { name: 'Review Content Updates 7' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('show alert if max lastPublishedDate is greated than the local storage value', async () => {
    const user = userEvent.setup();
    const lastPublishedDate = new Date('2025-05-01T22:20:44.989042Z');
    localStorage.setItem(
      `outOfSyncCountAlert-${mockGetEntityLinks.courseKey}`,
      String(lastPublishedDate.getTime() - 1000),
    );

    await renderCourseLibrariesPage(mockGetEntityLinks.courseKey);
    const allTab = await screen.findByRole('tab', { name: 'Libraries' });
    const reviewTab = await screen.findByRole('tab', { name: 'Review Content Updates 7' });
    // review tab should be open by default as outOfSyncCount is greater than 0
    expect(reviewTab).toHaveAttribute('aria-selected', 'true');

    await user.click(allTab);
    const alert = await screen.findByRole('alert');
    expect(
      await within(alert).findByText(
        '7 library components are out of sync. Review updates to accept or ignore changes',
      ),
    ).toBeInTheDocument();
  });

  it('doesnt show alert if max lastPublishedDate is less than the local storage value', async () => {
    const user = userEvent.setup();
    const lastPublishedDate = new Date('2025-05-01T22:20:44.989042Z');
    localStorage.setItem(
      `outOfSyncCountAlert-${mockGetEntityLinks.courseKey}`,
      String(lastPublishedDate.getTime() + 1000),
    );

    await renderCourseLibrariesPage(mockGetEntityLinks.courseKey);
    const allTab = await screen.findByRole('tab', { name: 'Libraries' });
    const reviewTab = await screen.findByRole('tab', { name: 'Review Content Updates 7' });
    // review tab should be open by default as outOfSyncCount is greater than 0
    expect(reviewTab).toHaveAttribute('aria-selected', 'true');
    await user.click(allTab);
    expect(allTab).toHaveAttribute('aria-selected', 'true');

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the read only out of sync alert when user lacks manage permission', async () => {
    const user = userEvent.setup();
    mockPermissions({ canViewLibraryUpdates: true, canManageLibraryUpdates: false });
    await renderCourseLibrariesPage(mockGetEntityLinks.courseKey);
    const allTab = await screen.findByRole('tab', { name: 'Libraries' });
    await user.click(allTab);
    const alert = await screen.findByRole('alert');
    expect(
      await within(alert).findByText(
        '7 library components are out of sync. Review updates to see what changed',
      ),
    ).toBeInTheDocument();
    expect(
      within(alert).queryByText(
        '7 library components are out of sync. Review updates to accept or ignore changes',
      ),
    ).not.toBeInTheDocument();
  });

  it('shows the restricted out of sync alert without Review button when user cannot view the source library', async () => {
    const user = userEvent.setup();
    mockPermissions({ 'lib:OpenedX:CSPROB3': false });
    await renderCourseLibrariesPage(mockGetEntityLinks.courseKey);
    await user.click(await screen.findByRole('tab', { name: 'Libraries' }));
    const alert = await screen.findByRole('alert');
    expect(
      await within(alert).findByText(
        '7 library components are out of sync. The course will keep its current content until someone '
          + 'authorized accepts the updates.',
      ),
    ).toBeInTheDocument();
    expect(within(alert).queryByRole('button', { name: 'Review' })).not.toBeInTheDocument();
    expect(within(alert).getByRole('button', { name: 'Dismiss' })).toBeInTheDocument();
  });

  it('keeps the Review button in the out of sync alert when user can view the source library', async () => {
    const user = userEvent.setup();
    await renderCourseLibrariesPage(mockGetEntityLinks.courseKey);
    await user.click(await screen.findByRole('tab', { name: 'Libraries' }));
    const alert = await screen.findByRole('alert');
    expect(await within(alert).findByRole('button', { name: 'Review' })).toBeInTheDocument();
  });

  it('does not show Review Updates button when user lacks manage permission', async () => {
    const user = userEvent.setup();
    mockPermissions({ canViewLibraryUpdates: true, canManageLibraryUpdates: false });
    await renderCourseLibrariesPage(mockGetEntityLinks.courseKey);
    const allTab = await screen.findByRole('tab', { name: 'Libraries' });
    await user.click(allTab);
    expect(screen.queryByRole('button', { name: 'Review Updates' })).not.toBeInTheDocument();
  });

  it('shows a View Library link on each card when the user can view the library', async () => {
    const user = userEvent.setup();
    await renderCourseLibrariesPage(mockGetEntityLinks.courseKey);
    await user.click(await screen.findByRole('tab', { name: 'Libraries' }));

    const links = await screen.findAllByRole('link', { name: 'View Library' });
    expect(links.length).toEqual(3);
    expect(links[0]).toHaveAttribute('href', expect.stringContaining('library/lib:OpenedX:CSPROB3'));
  });

  it('does not show the View Library link when user lacks view library permission', async () => {
    const user = userEvent.setup();
    mockPermissions({
      'lib:OpenedX:CSPROB': false,
      'lib:OpenedX:CSPROB2': false,
      'lib:OpenedX:CSPROB3': false,
    });
    await renderCourseLibrariesPage(mockGetEntityLinks.courseKey);
    await user.click(await screen.findByRole('tab', { name: 'Libraries' }));

    // The libraries are still listed, they just don't link to the library.
    expect(await screen.findByText('CS problems 3')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'View Library' })).not.toBeInTheDocument();
  });
});

describe('<CourseLibraries ReviewTab />', () => {
  beforeEach(() => {
    const mocks = initializeMocks();
    axiosMock = mocks.axiosMock;
    mockShowToast = mocks.mockShowToast;
    fetchMock.mockReset();
    mockFetchIndexDocuments.applyMock();
    mockGetEntityLinks.applyMock();
    localStorage.clear();
    mockSearchParamsGet.mockReturnValue('review');
    queryClient = mocks.queryClient;
    validateUserPermissionsMock = mocks.validateUserPermissionsMock;
    mockWaffleFlags({ enableAuthzCourseAuthoring: true });
    mockPermissions();
  });

  const renderCourseLibrariesReviewPage = async (courseKey?: string) => {
    const courseId = courseKey || mockGetEntityLinks.courseKey;
    render(
      <CourseAuthoringProvider courseId={courseId}>
        <CourseLibraries />
      </CourseAuthoringProvider>,
    );
  };

  it('shows the spinner before the query is complete', async () => {
    // This mock will never return data (it loads forever):
    await renderCourseLibrariesReviewPage(mockGetEntityLinks.courseKeyLoading);
    const spinner = await screen.findByRole('status');
    expect(spinner.textContent).toEqual('Loading...');
  });

  it('shows empty state when no readyToSync links are present', async () => {
    await renderCourseLibrariesReviewPage(mockGetEntityLinksSummaryByDownstreamContext.courseKeyUpToDate);
    const emptyMsg = await screen.findByText('All components are up to date');
    expect(emptyMsg).toBeInTheDocument();
  });

  it('links each item to where the course uses it, in a new tab under the router basename', async () => {
    const courseId = mockGetEntityLinks.courseKey;
    render(
      <CourseAuthoringProvider courseId={courseId}>
        <CourseLibraries />
      </CourseAuthoringProvider>,
      { routerProps: { basename: '/site', initialEntries: ['/site'] } },
    );

    // A section links to itself in the outline.
    const sectionLink = await screen.findByRole('link', { name: /View Section in Course/ });
    const sectionKey = 'block-v1:OpenEdx+DemoX+CourseX+type@chapter+block@20f2c12b8b7e4b4cab7a900576c78cv5';
    expect(sectionLink).toHaveAttribute('href', `/site/course/${courseId}?show=${encodeURIComponent(sectionKey)}`);
    expect(sectionLink).toHaveAttribute('target', '_blank');

    const hrefs = screen.getAllByRole('link').map((link) => link.getAttribute('href'));
    // A component links to the unit page of the unit it is in.
    const unitKey = 'block-v1:OpenEdx+DemoX+CourseX+type@vertical+block@43eb5cbc0ea2491aa93f968f5e705ebd';
    expect(hrefs).toContain(`/site/course/${courseId}/container/${unitKey}`);
    // A unit links to the subsection it is in, in the outline.
    const subsectionKey = 'block-v1:OpenEdx+DemoX+CourseX+type@sequential+block@46032ed27e6c47e887782fed91703240';
    expect(hrefs).toContain(`/site/course/${courseId}?show=${encodeURIComponent(subsectionKey)}`);
  });

  it('shows all readyToSync links', async () => {
    await renderCourseLibrariesReviewPage();
    const updateBtns = await screen.findAllByRole('button', { name: 'Update' });
    expect(updateBtns.length).toEqual(7);
    const ignoreBtns = await screen.findAllByRole('button', { name: 'Ignore' });
    expect(ignoreBtns.length).toEqual(7);
  });

  it('hides update and ignore buttons when user lacks manage permission', async () => {
    mockPermissions({ canViewLibraryUpdates: true, canManageLibraryUpdates: false });
    await renderCourseLibrariesReviewPage();

    const updateBtns = screen.queryAllByRole('button', { name: 'Update' });
    expect(updateBtns.length).toEqual(0);
    const ignoreBtns = screen.queryAllByRole('button', { name: 'Ignore' });
    expect(ignoreBtns.length).toEqual(0);

    const reviewBtns = await screen.findAllByRole('button', { name: 'Review Updates' });
    expect(reviewBtns.length).toEqual(7);
  });

  it('shows a permission notice instead of review actions when user cannot view the source library', async () => {
    mockPermissions({ 'lib:OpenedX:CSPROB3': false });
    await renderCourseLibrariesReviewPage();

    const notices = await screen.findAllByText(
      'You don\'t have permission to view this library. The course will keep its current content until someone authorized accepts the updates.',
    );
    expect(notices.length).toEqual(7);
    expect(screen.queryAllByRole('button', { name: 'Review Updates' }).length).toEqual(0);
    expect(screen.queryAllByRole('button', { name: 'Update' }).length).toEqual(0);
    expect(screen.queryAllByRole('button', { name: 'Ignore' }).length).toEqual(0);
  });

  it('disables accept and ignore changes buttons in preview modal for read-only users', async () => {
    const user = userEvent.setup();
    mockPermissions({ canViewLibraryUpdates: true, canManageLibraryUpdates: false });
    await renderCourseLibrariesReviewPage();
    const readOnlyMessage =
      'Your role doesn\'t include permission to do this. Contact your org admin to request access';

    const previewBtns = await screen.findAllByRole('button', { name: 'Review Updates' });
    expect(previewBtns.length).toEqual(7);
    await user.click(previewBtns[0]);
    const dialog = await screen.findByRole('dialog');
    const acceptBtn = await within(dialog).findByRole('button', { name: 'Accept changes' });
    expect(acceptBtn).toHaveAttribute('aria-disabled', 'true');
    const ignoreBtn = await within(dialog).findByRole('button', { name: 'Ignore changes' });
    expect(ignoreBtn).toBeDisabled();

    await user.hover(acceptBtn.closest('span') ?? acceptBtn);
    expect(await screen.findByText(readOnlyMessage)).toBeInTheDocument();
  });

  test.each([
    {
      label: 'update changes works with components',
      itemIndex: 0,
      expectedToastMsg: 'Success! "Dropdown" is updated',
    },
    {
      label: 'update changes works with containers',
      itemIndex: 5,
      expectedToastMsg: 'Success! "Unit 1" is updated',
    },
  ])('$label', async ({ itemIndex, expectedToastMsg }) => {
    const user = userEvent.setup();
    const mockInvalidateQueries = jest.spyOn(queryClient, 'invalidateQueries');
    const usageKey = mockGetEntityLinks.response[itemIndex].downstreamUsageKey;
    axiosMock.onPost(libraryBlockChangesUrl(usageKey)).reply(200, {});
    await renderCourseLibrariesReviewPage(mockGetEntityLinksSummaryByDownstreamContext.courseKey);
    const updateBtns = await screen.findAllByRole('button', { name: 'Update' });
    expect(updateBtns.length).toEqual(7);
    await user.click(updateBtns[itemIndex]);
    await waitFor(() => {
      expect(axiosMock.history.post.length).toEqual(1);
    });
    expect(axiosMock.history.post[0].url).toEqual(libraryBlockChangesUrl(usageKey));
    expect(mockShowToast).toHaveBeenCalledWith(expectedToastMsg);
    expect(mockInvalidateQueries).toHaveBeenCalledWith({
      queryKey: authoringKey('courseLibraries', 'course-v1:OpenEdx+DemoX+CourseX'),
    });
  });

  test.each([
    {
      label: 'update changes works in preview modal with components',
      itemIndex: 0,
      expectedToastMsg: 'Success! "Dropdown" is updated',
    },
    {
      label: 'update changes works in preview modal with containers',
      itemIndex: 5,
      expectedToastMsg: 'Success! "Unit 1" is updated',
    },
  ])('$label', async ({ itemIndex, expectedToastMsg }) => {
    const user = userEvent.setup();
    const mockInvalidateQueries = jest.spyOn(queryClient, 'invalidateQueries');
    const usageKey = mockGetEntityLinks.response[itemIndex].downstreamUsageKey;
    axiosMock.onPost(libraryBlockChangesUrl(usageKey)).reply(200, {});
    await renderCourseLibrariesReviewPage(mockGetEntityLinksSummaryByDownstreamContext.courseKey);
    const previewBtns = await screen.findAllByRole('button', { name: 'Review Updates' });
    expect(previewBtns.length).toEqual(7);
    await user.click(previewBtns[itemIndex]);
    const dialog = await screen.findByRole('dialog');
    const confirmBtn = await within(dialog).findByRole('button', { name: 'Accept changes' });
    await user.click(confirmBtn);
    await waitFor(() => {
      expect(axiosMock.history.post.length).toEqual(1);
    });
    expect(axiosMock.history.post[0].url).toEqual(libraryBlockChangesUrl(usageKey));
    expect(mockShowToast).toHaveBeenCalledWith(expectedToastMsg);
    expect(mockInvalidateQueries).toHaveBeenCalledWith({
      queryKey: authoringKey('courseLibraries', 'course-v1:OpenEdx+DemoX+CourseX'),
    });
  });

  test.each([
    {
      label: 'ignore change works with components',
      itemIndex: 0,
      expectedToastMsg:
        '"Dropdown" will remain out of sync with library content. You will be notified when this component is updated again.',
    },
    {
      label: 'ignore change works with containers',
      itemIndex: 5,
      expectedToastMsg:
        '"Unit 1" will remain out of sync with library content. You will be notified when this component is updated again.',
    },
  ])('$label', async ({ itemIndex, expectedToastMsg }) => {
    const user = userEvent.setup();
    const mockInvalidateQueries = jest.spyOn(queryClient, 'invalidateQueries');
    const usageKey = mockGetEntityLinks.response[itemIndex].downstreamUsageKey;
    axiosMock.onDelete(libraryBlockChangesUrl(usageKey)).reply(204, {});
    await renderCourseLibrariesReviewPage(mockGetEntityLinksSummaryByDownstreamContext.courseKey);
    const ignoreBtns = await screen.findAllByRole('button', { name: 'Ignore' });
    expect(ignoreBtns.length).toEqual(7);
    // Show confirmation modal on clicking ignore.
    await user.click(ignoreBtns[itemIndex]);
    const dialog = await screen.findByRole('dialog', { name: 'Ignore these changes?' });
    expect(dialog).toBeInTheDocument();
    const confirmBtn = await within(dialog).findByRole('button', { name: 'Ignore' });
    await user.click(confirmBtn);
    await waitFor(() => {
      expect(axiosMock.history.delete.length).toEqual(1);
    });
    expect(axiosMock.history.delete[0].url).toEqual(libraryBlockChangesUrl(usageKey));
    expect(mockShowToast).toHaveBeenCalledWith(expectedToastMsg);
    expect(mockInvalidateQueries).toHaveBeenCalledWith({
      queryKey: authoringKey('courseLibraries', 'course-v1:OpenEdx+DemoX+CourseX'),
    });
  });

  test.each([
    {
      label: 'ignore change works with components',
      itemIndex: 0,
      expectedToastMsg:
        '"Dropdown" will remain out of sync with library content. You will be notified when this component is updated again.',
    },
    {
      label: 'ignore change works with containers',
      itemIndex: 5,
      expectedToastMsg:
        '"Unit 1" will remain out of sync with library content. You will be notified when this component is updated again.',
    },
  ])('$label', async ({ itemIndex, expectedToastMsg }) => {
    const user = userEvent.setup();
    const mockInvalidateQueries = jest.spyOn(queryClient, 'invalidateQueries');
    const usageKey = mockGetEntityLinks.response[itemIndex].downstreamUsageKey;
    axiosMock.onDelete(libraryBlockChangesUrl(usageKey)).reply(204, {});
    await renderCourseLibrariesReviewPage(mockGetEntityLinksSummaryByDownstreamContext.courseKey);
    const previewBtns = await screen.findAllByRole('button', { name: 'Review Updates' });
    expect(previewBtns.length).toEqual(7);
    await user.click(previewBtns[itemIndex]);
    const previewDialog = await screen.findByRole('dialog');
    const ignoreBtn = await within(previewDialog).findByRole('button', { name: 'Ignore changes' });
    await user.click(ignoreBtn);
    // Show confirmation modal on clicking ignore.
    const dialog = await screen.findByRole('dialog', { name: 'Ignore these changes?' });
    expect(dialog).toBeInTheDocument();
    const confirmBtn = await within(dialog).findByRole('button', { name: 'Ignore' });
    await user.click(confirmBtn);
    await waitFor(() => {
      expect(axiosMock.history.delete.length).toEqual(1);
    });
    expect(axiosMock.history.delete[0].url).toEqual(libraryBlockChangesUrl(usageKey));
    expect(mockShowToast).toHaveBeenCalledWith(expectedToastMsg);
    expect(mockInvalidateQueries).toHaveBeenCalledWith({
      queryKey: authoringKey('courseLibraries', 'course-v1:OpenEdx+DemoX+CourseX'),
    });
  });

  it('should show sync modal with local changes', async () => {
    const itemIndex = 3;
    const user = userEvent.setup();
    await renderCourseLibrariesReviewPage(mockGetEntityLinksSummaryByDownstreamContext.courseKey);
    const previewBtns = await screen.findAllByRole('button', { name: 'Review Updates' });
    expect(previewBtns.length).toEqual(7);
    await user.click(previewBtns[itemIndex]);

    expect(screen.getByText('This library content has local edits.')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /course content/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /published library content/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /update to published library content/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /keep course content/i })).toBeInTheDocument();
  });

  it('keeps the Update button pending until the links refetch, then removes the card', async () => {
    const user = userEvent.setup();
    const usageKey = mockGetEntityLinks.response[0].downstreamUsageKey;
    axiosMock.onPost(libraryBlockChangesUrl(usageKey)).reply(200, {});
    await renderCourseLibrariesReviewPage(mockGetEntityLinksSummaryByDownstreamContext.courseKey);
    const updateBtns = await screen.findAllByRole('button', { name: 'Update' });
    expect(updateBtns.length).toEqual(7);

    // Hold the links refetch until the test releases it. Once released, the synced item is no longer ready to sync.
    let releaseRefetch = () => {};
    const refetchReleased = new Promise<void>((resolve) => {
      releaseRefetch = resolve;
    });
    jest.spyOn(api, 'getEntityLinks').mockImplementation(async (courseId, readyToSync) => {
      await refetchReleased;
      const links = await mockGetEntityLinks(courseId, readyToSync);
      return links.filter((link) => link.downstreamUsageKey !== usageKey);
    });

    try {
      await user.click(updateBtns[0]);
      await waitFor(() => {
        expect(mockShowToast).toHaveBeenCalledWith('Success! "Dropdown" is updated');
      });
      // The sync is done but the links have not refetched yet, so a second click must not send another sync.
      expect(updateBtns[0]).toHaveAttribute('aria-disabled', 'true');
      await user.click(updateBtns[0]);
      expect(axiosMock.history.post.length).toEqual(1);
    } finally {
      releaseRefetch();
    }

    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: 'Update' }).length).toEqual(6);
    });
    expect(axiosMock.history.post.length).toEqual(1);
  });

  it('keeps the first Update button pending when a second update cancels its links refetch', async () => {
    const user = userEvent.setup();
    const firstKey = mockGetEntityLinks.response[0].downstreamUsageKey;
    const secondKey = mockGetEntityLinks.response[1].downstreamUsageKey;
    axiosMock.onPost(libraryBlockChangesUrl(firstKey)).reply(200, {});
    axiosMock.onPost(libraryBlockChangesUrl(secondKey)).reply(200, {});
    await renderCourseLibrariesReviewPage(mockGetEntityLinksSummaryByDownstreamContext.courseKey);
    const updateBtns = await screen.findAllByRole('button', { name: 'Update' });
    expect(updateBtns.length).toEqual(7);

    // Hold every links refetch until the test releases them. Once released, both synced items are gone.
    let releaseRefetch = () => {};
    const refetchReleased = new Promise<void>((resolve) => {
      releaseRefetch = resolve;
    });
    jest.spyOn(api, 'getEntityLinks').mockImplementation(async (courseId, readyToSync) => {
      await refetchReleased;
      const links = await mockGetEntityLinks(courseId, readyToSync);
      return links.filter((link) => ![firstKey, secondKey].includes(link.downstreamUsageKey));
    });

    try {
      await user.click(updateBtns[0]);
      await waitFor(() => {
        expect(axiosMock.history.post.length).toEqual(1);
      });
      // The second update invalidates the links again, which cancels the refetch the first update is waiting for.
      await user.click(updateBtns[1]);
      await waitFor(() => {
        expect(axiosMock.history.post.length).toEqual(2);
      });
      await waitFor(() => {
        expect(mockShowToast).toHaveBeenCalledTimes(2);
      });
      expect(updateBtns[0]).toHaveAttribute('aria-disabled', 'true');
      expect(updateBtns[1]).toHaveAttribute('aria-disabled', 'true');
    } finally {
      releaseRefetch();
    }

    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: 'Update' }).length).toEqual(5);
    });
    expect(axiosMock.history.post.length).toEqual(2);
  });

  it('keeps the card and re-enables the Update button when the sync fails', async () => {
    const user = userEvent.setup();
    const mockInvalidateQueries = jest.spyOn(queryClient, 'invalidateQueries');
    const usageKey = mockGetEntityLinks.response[0].downstreamUsageKey;
    axiosMock.onPost(libraryBlockChangesUrl(usageKey)).reply(500, {});
    await renderCourseLibrariesReviewPage(mockGetEntityLinksSummaryByDownstreamContext.courseKey);
    const updateBtns = await screen.findAllByRole('button', { name: 'Update' });

    await user.click(updateBtns[0]);
    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith('Failed to update component');
    });
    await waitFor(() => {
      expect(updateBtns[0]).not.toHaveAttribute('aria-disabled', 'true');
    });
    expect(screen.getAllByRole('button', { name: 'Update' }).length).toEqual(7);
    expect(mockInvalidateQueries).not.toHaveBeenCalled();
  });

  it('re-enables the Update button if the item is still out of sync after the links refetch', async () => {
    const user = userEvent.setup();
    const usageKey = mockGetEntityLinks.response[0].downstreamUsageKey;
    axiosMock.onPost(libraryBlockChangesUrl(usageKey)).reply(200, {});
    await renderCourseLibrariesReviewPage(mockGetEntityLinksSummaryByDownstreamContext.courseKey);
    const updateBtns = await screen.findAllByRole('button', { name: 'Update' });

    await user.click(updateBtns[0]);
    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith('Success! "Dropdown" is updated');
    });
    await waitFor(() => {
      expect(updateBtns[0]).not.toHaveAttribute('aria-disabled', 'true');
    });
    expect(screen.getAllByRole('button', { name: 'Update' }).length).toEqual(7);

    // The button works again
    await user.click(updateBtns[0]);
    await waitFor(() => {
      expect(axiosMock.history.post.length).toEqual(2);
    });
  });

  it('updates an item that became ready to sync after the page loaded', async () => {
    const user = userEvent.setup();
    const usageKey = mockGetEntityLinks.response[0].downstreamUsageKey;
    axiosMock.onPost(libraryBlockChangesUrl(usageKey)).reply(200, {});
    let includeItem = false;
    jest.spyOn(api, 'getEntityLinks').mockImplementation(async (courseId, readyToSync) => {
      const links = await mockGetEntityLinks(courseId, readyToSync);
      return includeItem ? links : links.filter((link) => link.downstreamUsageKey !== usageKey);
    });
    await renderCourseLibrariesReviewPage(mockGetEntityLinksSummaryByDownstreamContext.courseKey);
    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: 'Update' }).length).toEqual(6);
    });

    // The library is published again while the page is open, so the item shows up after a refetch.
    includeItem = true;
    await act(() => invalidateLinksQuery(queryClient, mockGetEntityLinks.courseKey));
    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: 'Update' }).length).toEqual(7);
    });

    const mockInvalidateQueries = jest.spyOn(queryClient, 'invalidateQueries');
    await user.click(screen.getAllByRole('button', { name: 'Update' })[0]);
    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith('Success! "Dropdown" is updated');
    });
    expect(mockShowToast).not.toHaveBeenCalledWith('Failed to update component');
    expect(mockInvalidateQueries).toHaveBeenCalledWith({
      queryKey: authoringKey('courseLibraries', 'course-v1:OpenEdx+DemoX+CourseX'),
    });
  });
});
