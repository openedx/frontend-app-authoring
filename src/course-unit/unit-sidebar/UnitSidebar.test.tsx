import { useLocation } from 'react-router-dom';
import { userEvent } from '@testing-library/user-event';
import { cloneDeep } from 'lodash';
import { mergeAppConfig, WidgetOperationTypes } from '@openedx/frontend-base';

import { appId } from '@src/constants';
import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import { courseSectionVerticalMock } from '@src/course-unit/__mocks__';
import { getCourseSectionVerticalApiUrl } from '@src/course-unit/data/api';
import { mockWaffleFlags } from '@src/data/apiHooks.mock';
import { IframeProvider } from '@src/generic/hooks/context/iFrameContext';
import CourseAuthoringUnitSidebarSlot, {
  courseAuthoringUnitSidebarSlotId,
} from '@src/slots/CourseAuthoringUnitSidebarSlot';
import {
  addSlotOperations,
  initializeMocks,
  render,
  screen,
  waitFor,
  within,
} from '@src/testUtils';
import { unitSidebarApp, unitSidebarInfoPageWidgetId } from '@src/widgets/UnitSidebar';

import { UnitSidebarProvider, UnitSidebarSlotStateProvider } from './UnitSidebarContext';

/** The built-in pages, standing in for the real ones: what matters here is which show, and when. */
jest.mock('@src/widgets/UnitSidebar/sidebarPages', () => {
  const { useUnitSidebarContext: useContext } = jest.requireActual('./UnitSidebarContext');
  // A page that shows the sidebar's tab, and can select a component or a tab.
  const Page = ({ name }: { name: string; }) => {
    const { currentTabKey, setCurrentTabKey, setCurrentPageKey } = useContext();
    return (
      <div>
        <p>{name} page, tab {currentTabKey ?? 'none'}</p>
        <button type="button" onClick={() => setCurrentTabKey('settings')}>Open a tab</button>
        <button type="button" onClick={() => setCurrentPageKey(undefined, 'block-v1:a+b+c+type@html+block@1')}>
          Select a component
        </button>
      </div>
    );
  };
  return {
    InfoSidebar: () => <Page name="Info" />,
    AddSidebar: () => <Page name="Add" />,
    UnitAlignSidebar: () => <Page name="Align" />,
  };
});

// The legacy sidebar, which the page's tests cover.
jest.mock('@src/course-unit/legacy-sidebar', () => ({
  __esModule: true,
  default: ({ unitTitle }: { unitTitle: string; }) => <p>Legacy sidebar of {unitTitle}</p>,
}));

const courseId = 'course-v1:edX+DemoX+Demo_Course';
const blockId = courseSectionVerticalMock.xblock_info.id;

const LocationSearch = () => <p data-testid="location-search">{useLocation().search}</p>;

const renderSidebar = ({ readOnly = false } = {}) =>
  render(
    <IframeProvider>
      <CourseAuthoringProvider courseId={courseId}>
        <UnitSidebarProvider readOnly={readOnly}>
          <UnitSidebarSlotStateProvider>
            <CourseAuthoringUnitSidebarSlot
              blockId={blockId}
              courseId={courseId}
              unitTitle="Unit 1"
              xBlocks={[]}
              readOnly={readOnly}
              isUnitVerticalType
              isSplitTestType={false}
            />
            <LocationSearch />
          </UnitSidebarSlotStateProvider>
        </UnitSidebarProvider>
      </CourseAuthoringProvider>
    </IframeProvider>,
    { path: '/course/:courseId/container/:blockId', params: { courseId, blockId } },
  );

const rail = () => within(screen.getByTestId('sidebar-toggle'));
const railButtons = () => rail().getAllByRole('button').map((button) => button.getAttribute('aria-label'));

describe('the unit sidebar', () => {
  let mocks: ReturnType<typeof initializeMocks>;

  beforeEach(() => {
    mocks = initializeMocks();
    mockWaffleFlags({ enableAuthzCourseAuthoring: false });
    mergeAppConfig(appId, { ENABLE_UNIT_PAGE_NEW_DESIGN: true });
    mocks.axiosMock.onGet(getCourseSectionVerticalApiUrl(blockId)).reply(200, courseSectionVerticalMock);
    addSlotOperations(unitSidebarApp.slots ?? []);
  });

  it('shows its built-in pages, Info first, and follows the page in the address', async () => {
    renderSidebar();

    expect(await screen.findByText('Info page, tab none')).toBeInTheDocument();
    expect(railButtons()).toEqual(['Toggle', 'Info', 'Add', 'Align']);

    await userEvent.click(rail().getByRole('button', { name: 'Align' }));

    expect(await screen.findByText('Align page, tab none')).toBeInTheDocument();
    expect(screen.getByTestId('location-search')).toHaveTextContent('?sidebar=align');
  });

  it('resets the tab when the page changes', async () => {
    renderSidebar();

    await userEvent.click(await screen.findByRole('button', { name: 'Open a tab' }));
    expect(screen.getByText('Info page, tab settings')).toBeInTheDocument();

    await userEvent.click(rail().getByRole('button', { name: 'Add' }));

    expect(await screen.findByText('Add page, tab none')).toBeInTheDocument();
  });

  it('leaves out the Add page when the unit is read-only', async () => {
    renderSidebar({ readOnly: true });

    expect(await screen.findByText('Info page, tab none')).toBeInTheDocument();
    expect(railButtons()).toEqual(['Toggle', 'Info', 'Align']);
  });

  it('leaves out the Add page for those who cannot edit the course', async () => {
    mockWaffleFlags({ enableAuthzCourseAuthoring: true });
    mocks.validateUserPermissionsMock.mockResolvedValue({ canEditCourseContent: false });

    renderSidebar();

    expect(await screen.findByText('Info page, tab none')).toBeInTheDocument();
    await waitFor(() => expect(mocks.validateUserPermissionsMock).toHaveBeenCalled());
    await waitFor(() => expect(railButtons()).toEqual(['Toggle', 'Info', 'Align']));
  });

  it('leaves out the Align page where taxonomies are off', async () => {
    mergeAppConfig(appId, { ENABLE_TAGGING_TAXONOMY_PAGES: false });

    renderSidebar();

    expect(await screen.findByText('Info page, tab none')).toBeInTheDocument();
    expect(railButtons()).toEqual(['Toggle', 'Info', 'Add']);
  });

  it('disables the Add page, and says why, while a component is selected', async () => {
    renderSidebar();
    expect(rail().getByRole('button', { name: 'Add' })).toBeEnabled();

    await userEvent.click(await screen.findByRole('button', { name: 'Select a component' }));

    const addButton = rail().getByRole('button', { name: 'Add' });
    expect(addButton).toBeDisabled();
    await userEvent.hover(addButton);
    expect(await screen.findByText('Cannot add content to components')).toBeInTheDocument();
  });

  it('disables the Add page in a split test', async () => {
    const splitTest = cloneDeep(courseSectionVerticalMock);
    splitTest.xblock_info.category = 'split_test';
    mocks.axiosMock.onGet(getCourseSectionVerticalApiUrl(blockId)).reply(200, splitTest);

    renderSidebar();

    await waitFor(() => expect(rail().getByRole('button', { name: 'Add' })).toBeDisabled());
  });

  it('lets a site replace a page and add its own', async () => {
    addSlotOperations([
      {
        slotId: courseAuthoringUnitSidebarSlotId,
        id: unitSidebarInfoPageWidgetId,
        op: WidgetOperationTypes.REPLACE,
        relatedId: unitSidebarInfoPageWidgetId,
        component: ({ unitTitle }: { unitTitle: string; }) => <p>About {unitTitle}</p>,
      },
      {
        slotId: courseAuthoringUnitSidebarSlotId,
        id: 'org.example.widget.analytics',
        op: WidgetOperationTypes.APPEND,
        component: ({ blockId: id }: { blockId: string; }) => <p>Analytics for {id}</p>,
      },
      {
        slotId: courseAuthoringUnitSidebarSlotId,
        op: WidgetOperationTypes.OPTIONS,
        relatedId: 'org.example.widget.analytics',
        options: { pageKey: 'analytics', icon: () => null, title: { id: 'analytics', defaultMessage: 'Analytics' } },
      },
    ]);

    renderSidebar();

    expect(await screen.findByText('About Unit 1')).toBeInTheDocument();
    expect(railButtons()).toEqual(['Toggle', 'Info', 'Add', 'Align', 'Analytics']);

    await userEvent.click(rail().getByRole('button', { name: 'Analytics' }));

    expect(screen.getByText(`Analytics for ${blockId}`)).toBeInTheDocument();
    expect(screen.getByTestId('location-search')).toHaveTextContent('?sidebar=analytics');
  });

  it('shows the legacy sidebar, and no pages, without the new design', async () => {
    mergeAppConfig(appId, { ENABLE_UNIT_PAGE_NEW_DESIGN: false });

    renderSidebar();

    expect(await screen.findByText('Legacy sidebar of Unit 1')).toBeInTheDocument();
    expect(screen.queryByTestId('sidebar-toggle')).not.toBeInTheDocument();
    expect(screen.queryByText('Info page, tab none')).not.toBeInTheDocument();
  });
});
