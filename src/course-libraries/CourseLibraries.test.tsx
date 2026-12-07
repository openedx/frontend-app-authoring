import fetchMock from 'fetch-mock-jest';

import userEvent from '@testing-library/user-event';
import MockAdapter from 'axios-mock-adapter/types';
import { QueryClient } from '@tanstack/react-query';
import {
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
import { CourseLibraries } from './CourseLibraries';
import {
  mockGetEntityLinks,
  mockGetEntityLinksSummaryByDownstreamContext,
  mockFetchIndexDocuments,
  mockUseLibBlockMetadata,
} from './data/api.mocks';

mockContentSearchConfig.applyMock();
mockGetEntityLinks.applyMock();
mockGetEntityLinksSummaryByDownstreamContext.applyMock();
mockUseLibBlockMetadata.applyMock();

const searchParamsGetMock = jest.fn();
let axiosMock: MockAdapter;
let mockShowToast: (message: string, action?: ToastActionData) => void;
let queryClient: QueryClient;
let validateUserPermissionsMock: jest.SpiedFunction<typeof validateUserPermissions>;

jest.mock('../studio-home/hooks', () => ({
  useStudioHome: () => ({
    isLoadingPage: false,
    isFailedLoadingPage: false,
    librariesV2Enabled: true,
  }),
}));

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'), // use actual for all non-hook parts
  useSearchParams: () => [{
    get: searchParamsGetMock,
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

describe('<CourseLibraries />', () => {
  beforeEach(() => {
    const mocks = initializeMocks();
    validateUserPermissionsMock = mocks.validateUserPermissionsMock;
    fetchMock.mockReset();
    mockFetchIndexDocuments.applyMock();
    localStorage.clear();
    searchParamsGetMock.mockReturnValue('all');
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
        '7 library components are out of sync. Current content will remain unchanged until a member with '
          + 'review permissions accepts updates.',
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
    localStorage.clear();
    searchParamsGetMock.mockReturnValue('review');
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
      'You do not have permission to review updates for this library. The course content will remain on its '
        + 'current version until a member with review permissions accepts the changes.',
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
      queryKey: ['courseLibraries', 'course-v1:OpenEdx+DemoX+CourseX'],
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
      queryKey: ['courseLibraries', 'course-v1:OpenEdx+DemoX+CourseX'],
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
      queryKey: ['courseLibraries', 'course-v1:OpenEdx+DemoX+CourseX'],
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
      queryKey: ['courseLibraries', 'course-v1:OpenEdx+DemoX+CourseX'],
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
});
