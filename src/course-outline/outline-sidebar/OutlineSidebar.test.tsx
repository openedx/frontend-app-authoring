import { userEvent } from '@testing-library/user-event';

import { mergeAppConfig, WidgetOperationTypes } from '@openedx/frontend-base';

import { appId } from '@src/constants';
import { mockWaffleFlags } from '@src/data/apiHooks.mock';
import {
  addSlotOperations,
  initializeMocks,
  render,
  screen,
  waitFor,
  within,
} from '@src/testUtils';
import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import { CourseOutlineProvider } from '@src/course-outline/CourseOutlineContext';
import CourseAuthoringOutlineSidebarSlot from '@src/slots/CourseAuthoringOutlineSidebarSlot';

import outlineSidebarApp, { outlineSidebarHelpPageWidgetId } from '@src/widgets/OutlineSidebar/app';
// The sidebar's pages are lazy. Loading them here keeps the cost of the import out of the first test's time limit.
import '@src/widgets/OutlineSidebar/sidebarPages';
import { OutlineSidebarProvider } from './OutlineSidebarContext';

// Mock the useCourseDetails hook
jest.mock('@src/course-outline/data/apiHooks', () => ({
  useCourseDetails: jest.fn().mockReturnValue({ isPending: false, data: { title: 'Test Course' } }),
  useCourseBestPractices: jest.fn().mockReturnValue({
    data: undefined,
    isPending: false,
    isError: false,
    isSuccess: false,
    error: null,
  }),
  useCourseLaunch: jest.fn().mockReturnValue({
    data: undefined,
    isPending: false,
    isError: false,
    isSuccess: false,
    error: null,
  }),
  useCreateCourseBlock: jest.fn(),
  useCourseItemData: jest.fn().mockReturnValue({ data: {} }),
  useDuplicateItem: jest.fn().mockReturnValue({ mutate: jest.fn() }),
  useDeleteCourseItem: jest.fn().mockReturnValue({ mutateAsync: jest.fn() }),
  useConfigureSection: jest.fn().mockReturnValue({ mutate: jest.fn() }),
  useConfigureSubsection: jest.fn().mockReturnValue({ mutate: jest.fn() }),
  useConfigureUnit: jest.fn().mockReturnValue({ mutate: jest.fn() }),
  usePasteItem: jest.fn().mockReturnValue({ mutate: jest.fn() }),
  useUpdateCourseSectionHighlights: jest.fn().mockReturnValue({ mutate: jest.fn() }),
  useCourseOutlineSavingStatus: jest.fn().mockReturnValue(''),
  useCourseOutlineReindexStatus: jest.fn().mockReturnValue({ reindexLoadingStatus: 'in-progress', reindexError: null }),
  useReorderSections: jest.fn().mockReturnValue({ mutateAsync: jest.fn() }),
  useReorderSubsections: jest.fn().mockReturnValue({ mutateAsync: jest.fn() }),
  useReorderUnits: jest.fn().mockReturnValue({ mutateAsync: jest.fn() }),
}));

const courseId = '123';

const extraWrapper = ({ children }) => (
  <CourseAuthoringProvider courseId={courseId}>
    <CourseOutlineProvider>
      <OutlineSidebarProvider>
        {children}
      </OutlineSidebarProvider>
    </CourseOutlineProvider>
  </CourseAuthoringProvider>
);

const renderComponent = () =>
  render(
    <CourseAuthoringOutlineSidebarSlot courseId={courseId} courseName="Test Course" sections={[]} />,
    { extraWrapper },
  );

const railButtons = () =>
  within(screen.getByTestId('sidebar-toggle')).getAllByRole('button')
    .map((button) => button.getAttribute('aria-label'));

describe('the outline sidebar', () => {
  let mocks: ReturnType<typeof initializeMocks>;

  beforeEach(() => {
    mocks = initializeMocks();
    mockWaffleFlags({ enableAuthzCourseAuthoring: false });
    addSlotOperations(outlineSidebarApp.slots ?? []);
  });

  it('should render the new sidebar by default', async () => {
    renderComponent();

    // Check that the new sidebar is rendered, with the Info page
    await waitFor(() => {
      expect(screen.getByText('Test Course')).toBeInTheDocument();
    });

    const sidebarToggle = screen.getByTestId('sidebar-toggle');
    expect(sidebarToggle).toBeInTheDocument();

    // Hide the sidebar
    const toggleButton = within(sidebarToggle).getByRole('button', { name: 'Toggle' });
    expect(toggleButton).toBeInTheDocument();
    await userEvent.click(toggleButton);

    // Check that there are no more Info sidebar elements
    expect(screen.queryByText('Test Course')).not.toBeInTheDocument();

    // Show the sidebar
    await userEvent.click(toggleButton);

    // Check that the new sidebar is rendered, with the Info page
    await waitFor(() => {
      expect(screen.getByText('Test Course')).toBeInTheDocument();
    });

    // Change page
    await userEvent.click(screen.getByRole('button', { name: 'Help' }));

    // Check that the help page is rendered
    expect(await screen.findByText('Creating your course organization')).toBeInTheDocument();
  });

  it('shows its built-in pages to those who can edit the course', async () => {
    renderComponent();

    await waitFor(() => {
      expect(railButtons()).toEqual(['Toggle', 'Info', 'Add', 'Align', 'Help']);
    });
  });

  it('leaves out the Add page for those who cannot edit the course', async () => {
    mockWaffleFlags({ enableAuthzCourseAuthoring: true });
    mocks.validateUserPermissionsMock.mockResolvedValue({ canEditCourseContent: false });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Test Course')).toBeInTheDocument();
    });
    expect(railButtons()).toEqual(['Toggle', 'Info', 'Align', 'Help']);
  });

  it('leaves out the Align page where taxonomies are off', async () => {
    mergeAppConfig(appId, { ENABLE_TAGGING_TAXONOMY_PAGES: false });

    renderComponent();

    await waitFor(() => {
      expect(railButtons()).toEqual(['Toggle', 'Info', 'Add', 'Help']);
    });
  });

  it('lets a site remove a page and add its own', async () => {
    addSlotOperations([
      {
        slotId: 'org.openedx.frontend.slot.authoring.outlineSidebar.v1',
        op: WidgetOperationTypes.REMOVE,
        relatedId: outlineSidebarHelpPageWidgetId,
      },
      {
        slotId: 'org.openedx.frontend.slot.authoring.outlineSidebar.v1',
        id: 'org.example.widget.analytics',
        op: WidgetOperationTypes.APPEND,
        component: ({ courseId: id }: { courseId: string; }) => <p>Analytics for {id}</p>,
      },
      {
        slotId: 'org.openedx.frontend.slot.authoring.outlineSidebar.v1',
        op: WidgetOperationTypes.OPTIONS,
        relatedId: 'org.example.widget.analytics',
        options: { pageKey: 'analytics', icon: () => null, title: { id: 'analytics', defaultMessage: 'Analytics' } },
      },
    ]);

    renderComponent();

    await waitFor(() => {
      expect(railButtons()).toEqual(['Toggle', 'Info', 'Add', 'Align', 'Analytics']);
    });
    await userEvent.click(within(screen.getByTestId('sidebar-toggle')).getByRole('button', { name: 'Analytics' }));
    expect(screen.getByText(`Analytics for ${courseId}`)).toBeInTheDocument();
  });
});
