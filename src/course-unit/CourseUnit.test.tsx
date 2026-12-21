import fetchMock from 'fetch-mock-jest';
import userEvent from '@testing-library/user-event';
import MockAdapter from 'axios-mock-adapter';
import { Helmet } from 'react-helmet';
import { getAuthenticatedHttpClient, camelCaseObject, mergeAppConfig, getSiteConfig } from '@openedx/frontend-base';
import { cloneDeep, set } from 'lodash';

import {
  act,
  addSlotOperations,
  cleanup,
  fireEvent,
  initializeMocks,
  render,
  waitFor,
  within,
  screen,
} from '@src/testUtils';
import mockResult from '@src/library-authoring/__mocks__/library-search.json';
import { IFRAME_FEATURE_POLICY, NOTIFICATION_MESSAGES, appId } from '@src/constants';
import { mockWaffleFlags } from '@src/data/apiHooks.mock';
import pasteComponentMessages from '@src/generic/clipboard/paste-component/messages';
import { getClipboardUrl } from '@src/generic/data/api';
import { IframeProvider } from '@src/generic/hooks/context/iFrameContext';
import { getCmsOrigin } from '@src/generic/hooks/origins';
import { getDownstreamApiUrl } from '@src/generic/unlink-modal/data/api';
import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import { mockContentData } from '@src/content-tags-drawer/data/api.mocks';
import {
  mockContentLibrary,
  mockGetContentLibraryV2List,
  mockLibraryBlockMetadata,
} from '@src/library-authoring/data/api.mocks';

import { mockContentSearchConfig } from '@src/search-manager/data/api.mock';
import { getCourseItemApiUrl } from '@src/course-outline/data/api';
import {
  getCourseSectionVerticalApiUrl,
  getCourseVerticalChildrenApiUrl,
  getCourseOutlineInfoUrl,
  getXBlockBaseApiUrl,
  postXBlockBaseApiUrl,
} from './data/api';
import {
  loadCourseOutlineInfo,
  loadCourseSectionVertical,
  loadCourseVerticalChildren,
} from './data/apiHooks.mock';
import {
  courseCreateXblockMock,
  courseSectionVerticalMock,
  courseUnitMock,
  courseVerticalChildrenMock,
  clipboardMockResponse,
  courseOutlineInfoMock,
} from './__mocks__';
import { clipboardUnit, clipboardXBlock } from '../__mocks__';
import pasteNotificationsMessages from './clipboard/paste-notification/messages';
import headerTitleMessages from './header-title/messages';
import courseSequenceMessages from './course-sequence/messages';
import { extractCourseUnitId } from './legacy-sidebar/utils';
import CourseUnit from './CourseUnit';

import tagsDrawerMessages from '../content-tags-drawer/messages';
import configureModalMessages from '../generic/configure-modal/messages';
import { getContentTaxonomyTagsApiUrl, getContentTaxonomyTagsCountApiUrl } from '../content-tags-drawer/data/api';
import { getXBlockApiUrl } from '../course-outline/data/api';
import addComponentMessages from './add-component/messages';
import { messageTypes, PUBLISH_TYPES, UNIT_VISIBILITY_STATES } from './constants';
import moveModalMessages from './move-modal/messages';
import xblockContainerIframeMessages from './xblock-container-iframe/messages';
import headerNavigationsMessages from './header-navigations/messages';
import legacySidebarMessages from './legacy-sidebar/messages';
import unitInfoMessages from './unit-sidebar/unit-info/messages';
import messages from './messages';

import { getApiWaffleFlagsUrl } from '../data/api';
import { unitSidebarApp } from '@src/widgets/UnitSidebar';
// The sidebar's pages are lazy. Loading them here keeps the cost of the import out of the first test's time limit.
import '@src/widgets/UnitSidebar/sidebarPages';
// The library picker on the sidebar's Add page is lazy too.
import '@src/library-authoring/component-picker/ComponentPicker';
import { addXBlockEditorApps } from '@src/slots/XBlockEditorSlot/testUtils';

let axiosMock;
let queryClient;
let mockShowToast;
let mockCloseToast;
let validateUserPermissionsMock;
const courseId = '123';
const mockBlockId = courseSectionVerticalMock.xblock_info.id;
const sequenceId = 'block-v1:edX+DemoX+Demo_Course+type@sequential+block@19a30717eff543078a5d94ae9d6c18a5';
const unitDisplayName = courseSectionVerticalMock.xblock_info.display_name;
const mockedUsedNavigate = jest.fn();
const userName = 'openedx';
const handleConfigureSubmitMock = jest.fn();
mockContentSearchConfig.applyMock();
mockContentLibrary.applyMock();
mockGetContentLibraryV2List.applyMock();
mockLibraryBlockMetadata.applyMock();
mockContentData.applyMock();

const {
  block_id: id,
  user_partition_info: userPartitionInfo,
} = courseVerticalChildrenMock.children[0];
const userPartitionInfoFormatted = camelCaseObject(userPartitionInfo);

const postXBlockBody = {
  parent_locator: mockBlockId,
  staged_content: 'clipboard',
};

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useParams: () => ({ blockId: mockBlockId, sequenceId }),
  useNavigate: () => mockedUsedNavigate,
}));

jest.mock('@src/studio-home/hooks', () => ({
  useStudioHome: () => ({
    isLoadingPage: false,
    isFailedLoadingPage: false,
    librariesV2Enabled: true,
  }),
}));

/**
 * Simulates receiving a post message event for testing purposes.
 * This can be used to mimic events like deletion or other actions
 * sent from Backbone or other sources via postMessage.
 *
 * @param type - The type of the message event (e.g., 'deleteXBlock').
 * @param payload - The payload data for the message event.
 */
function simulatePostMessageEvent(type: string, payload?: object) {
  const messageEvent = new MessageEvent('message', {
    data: { type, payload },
    origin: getCmsOrigin(),
  });

  window.dispatchEvent(messageEvent);
}

const RootWrapper = () => (
  <IframeProvider>
    <CourseAuthoringProvider courseId={courseId}>
      <CourseUnit />
    </CourseAuthoringProvider>
  </IframeProvider>
);

describe('<CourseUnit />', () => {
  beforeEach(async () => {
    const mocks = initializeMocks();
    addXBlockEditorApps();
    // Most tests here cover the legacy unit page. The tests of the new design turn this on themselves.
    mergeAppConfig(appId, { ENABLE_UNIT_PAGE_NEW_DESIGN: false });
    // The sidebar's pages, which Authoring adds to a site.
    addSlotOperations(unitSidebarApp.slots ?? []);

    window.scrollTo = jest.fn();
    global.localStorage.clear();
    queryClient = mocks.queryClient;
    mockShowToast = mocks.mockShowToast;
    mockCloseToast = mocks.mockCloseToast;
    axiosMock = mocks.axiosMock;
    mockWaffleFlags({ enableAuthzCourseAuthoring: true });
    validateUserPermissionsMock = mocks.validateUserPermissionsMock;
    validateUserPermissionsMock.mockResolvedValue({
      isLoading: false,
      canViewCourse: true,
      canEditCourseContent: true,
      canPublishCourseContent: true,
      canViewLibrary: true,
    });
    axiosMock
      .onGet(getClipboardUrl())
      .reply(200, clipboardUnit);
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, courseSectionVerticalMock);
    await loadCourseSectionVertical(queryClient, mockBlockId);
    axiosMock
      .onGet(getCourseVerticalChildrenApiUrl(mockBlockId))
      .reply(200, courseVerticalChildrenMock);
    await loadCourseVerticalChildren(queryClient, mockBlockId);
    axiosMock
      .onGet(getContentTaxonomyTagsApiUrl(mockBlockId))
      .reply(200, { taxonomies: [] });
    axiosMock
      .onGet(getContentTaxonomyTagsCountApiUrl(mockBlockId))
      .reply(200, 17);
    axiosMock.onGet(getApiWaffleFlagsUrl()).reply(200, {
      waffle_flags: {
        'studio.enable_new_video_uploads_page': true,
      },
    });
  });

  it('render CourseUnit component correctly', async () => {
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: false,
    });
    render(<RootWrapper />);
    const currentSectionName = courseSectionVerticalMock.xblock_info.ancestor_info.ancestors[1].display_name;
    const currentSubSectionName = courseSectionVerticalMock.xblock_info.ancestor_info.ancestors[1].display_name;

    const unitHeaderTitle = await screen.findByTestId('unit-header-title');
    expect(await screen.findByText(unitDisplayName)).toBeInTheDocument();
    expect(within(unitHeaderTitle).getByRole('button', { name: headerTitleMessages.altButtonEdit.defaultMessage }))
      .toBeInTheDocument();
    expect(within(unitHeaderTitle).getByRole('button', { name: headerTitleMessages.altButtonSettings.defaultMessage }))
      .toBeInTheDocument();
    expect(await screen.findByRole('button', { name: headerNavigationsMessages.viewLiveButton.defaultMessage }))
      .toBeInTheDocument();
    expect(await screen.findByRole('button', { name: headerNavigationsMessages.previewButton.defaultMessage }))
      .toBeInTheDocument();
    expect(await screen.findByRole('button', { name: currentSectionName })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: currentSubSectionName })).toBeInTheDocument();
  });

  it('sets the page title through Helmet', async () => {
    render(<RootWrapper />);
    expect(await screen.findByTestId('unit-header-title')).toBeInTheDocument();
    await waitFor(() => {
      expect(Helmet.peek().title).toEqual(`${unitDisplayName} | ${getSiteConfig().siteName}`);
    });
  });

  it('renders one main landmark, holding the title, the unit content and the sidebar', async () => {
    render(<RootWrapper />);
    const iframe = await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);

    const main = screen.getByRole('main');
    expect(main).toContainElement(iframe);
    expect(main).toContainElement(screen.getByTestId('unit-header-title'));
    expect(main).toContainElement(screen.getByTestId('course-unit-sidebar'));
  });

  it('renders the loading state inside the main landmark', () => {
    axiosMock.onGet(getCourseSectionVerticalApiUrl(mockBlockId)).reply(() => new Promise(() => {}));
    queryClient.clear();
    render(<RootWrapper />);

    expect(screen.getByRole('main')).toContainElement(screen.getByRole('status'));
  });

  it('sits in the container the width of the site header', async () => {
    render(<RootWrapper />);
    const unitHeaderTitle = await screen.findByTestId('unit-header-title');
    expect(unitHeaderTitle.closest('.container-fluid')).toHaveClass('container-mw-xl');
  });

  it('renders the course unit iframe with correct attributes', async () => {
    render(<RootWrapper />);

    const iframe = await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
    expect(iframe).toHaveAttribute('src', `${getSiteConfig().cmsBaseUrl}/container_embed/${mockBlockId}`);
    expect(iframe).toHaveAttribute('allow', IFRAME_FEATURE_POLICY);
    expect(iframe).toHaveAttribute('style', 'height: 0px;');
    expect(iframe).toHaveAttribute('scrolling', 'no');
    expect(iframe).toHaveAttribute('referrerpolicy', 'origin');
    expect(iframe).toHaveAttribute('loading', 'lazy');
    expect(iframe).toHaveAttribute('frameborder', '0');
  });

  it('adjusts iframe height dynamically based on courseXBlockDropdownHeight postMessage event', async () => {
    render(<RootWrapper />);

    let iframe = await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
    expect(iframe).toHaveAttribute('style', 'height: 0px;');
    simulatePostMessageEvent(messageTypes.toggleCourseXBlockDropdown, {
      courseXBlockDropdownHeight: 200,
    });
    iframe = await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
    expect(iframe).toHaveAttribute('style', 'height: 200px;');
  });

  it('displays an error alert when a studioAjaxError message is received', async () => {
    render(<RootWrapper />);

    const xblocksIframe = await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
    expect(xblocksIframe).toBeInTheDocument();
    simulatePostMessageEvent(messageTypes.studioAjaxError, {
      error: 'Some error text...',
    });
    expect(await screen.findByTestId('saving-error-alert')).toBeInTheDocument();
  });

  it('renders XBlock iframe and opens legacy edit modal on editXBlock message', async () => {
    render(<RootWrapper />);

    const xblocksIframe = await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
    expect(xblocksIframe).toBeInTheDocument();
    simulatePostMessageEvent(messageTypes.editXBlock, { id: mockBlockId });

    const legacyXBlockEditModalIframe = await screen.findByTitle(
      xblockContainerIframeMessages.legacyEditModalIframeTitle.defaultMessage,
    );
    expect(legacyXBlockEditModalIframe).toBeInTheDocument();
  });

  it('ignores iframe messages from another origin than the CMS\'s', async () => {
    render(<RootWrapper />);
    await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);

    const fromAttacker = (type: string, payload: object) =>
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { type, payload },
          origin: 'http://attacker.example.org',
        }),
      );
    fromAttacker(messageTypes.editXBlock, { id: mockBlockId });
    fromAttacker(messageTypes.deleteXBlock, { usageId: mockBlockId });
    fromAttacker(messageTypes.handleViewXBlockContent, { usageId: 'block-v1:attacker' });
    // The same kind of message from the CMS does act. By the time its dialog shows, the ones above would have acted
    // too, had they been accepted.
    simulatePostMessageEvent(messageTypes.unlinkXBlock, { usageId: mockBlockId });
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    expect(screen.queryByTitle(xblockContainerIframeMessages.legacyEditModalIframeTitle.defaultMessage))
      .not.toBeInTheDocument();
    expect(screen.queryByText('Delete this component?')).not.toBeInTheDocument();
    expect(mockedUsedNavigate).not.toHaveBeenCalledWith(expect.stringContaining('block-v1:attacker'));
  });

  it('takes editXBlock, and only that, when the page sends it to itself', async () => {
    render(<RootWrapper />);
    await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);

    const fromSelf = (type: string, payload: object) =>
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { type, payload },
          origin: window.location.origin,
          source: window,
        }),
      );
    fromSelf(messageTypes.deleteXBlock, { usageId: mockBlockId });
    fromSelf(messageTypes.editXBlock, { id: mockBlockId });

    expect(await screen.findByTitle(xblockContainerIframeMessages.legacyEditModalIframeTitle.defaultMessage))
      .toBeInTheDocument();
    expect(screen.queryByText('Delete this component?')).not.toBeInTheDocument();
  });

  it('renders the xBlocks iframe and opens the tags drawer on postMessage event', async () => {
    render(<RootWrapper />);

    await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);

    simulatePostMessageEvent(messageTypes.openManageTags, { contentId: mockBlockId });

    await screen.findByText(tagsDrawerMessages.headerSubtitle.defaultMessage);
  });

  it('closes the legacy edit modal when closeXBlockEditorModal message is received', async () => {
    render(<RootWrapper />);

    const xblocksIframe = await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
    expect(xblocksIframe).toBeInTheDocument();
    simulatePostMessageEvent(messageTypes.closeXBlockEditorModal, { id: mockBlockId });

    const legacyXBlockEditModalIframe = screen.queryByTitle(
      xblockContainerIframeMessages.legacyEditModalIframeTitle.defaultMessage,
    );
    expect(legacyXBlockEditModalIframe).not.toBeInTheDocument();
  });

  it('closes legacy edit modal and updates course unit sidebar after saveEditedXBlockData message', async () => {
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: false,
    });
    render(<RootWrapper />);

    const xblocksIframe = await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
    expect(xblocksIframe).toBeInTheDocument();
    simulatePostMessageEvent(messageTypes.saveEditedXBlockData);

    const legacyXBlockEditModalIframe = screen.queryByTitle(
      xblockContainerIframeMessages.legacyEditModalIframeTitle.defaultMessage,
    );
    expect(legacyXBlockEditModalIframe).not.toBeInTheDocument();

    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          has_changes: true,
          published_by: userName,
        },
      });

    const courseUnitSidebar = await screen.findByTestId('course-unit-sidebar');
    expect(
      within(courseUnitSidebar).getByText(legacySidebarMessages.sidebarTitleDraftUnpublishedChanges.defaultMessage),
    ).toBeInTheDocument();
    expect(
      within(courseUnitSidebar).getByText(legacySidebarMessages.releaseStatusTitle.defaultMessage),
    ).toBeInTheDocument();
    expect(
      within(courseUnitSidebar).queryByRole('button', {
        name: legacySidebarMessages.actionButtonPublishTitle.defaultMessage,
      }),
    ).toBeInTheDocument();
  });

  it('loads a content experiment again after saveEditedXBlockData message', async () => {
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: { ...courseSectionVerticalMock.xblock_info, category: 'split_test' },
      });
    render(<RootWrapper />);

    await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
    axiosMock.resetHistory();
    simulatePostMessageEvent(messageTypes.saveEditedXBlockData);

    await waitFor(() => {
      expect(axiosMock.history.get.map((request) => request.url)).toContain(
        getCourseSectionVerticalApiUrl(mockBlockId),
      );
    });
    expect(await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage))
      .toBeInTheDocument();
  });

  it('shows the error alert and keeps the component when deleting it fails', async () => {
    const user = userEvent.setup();
    const usageId = courseVerticalChildrenMock.children[0].block_id;
    axiosMock.onDelete(getXBlockBaseApiUrl(usageId)).reply(500, {});
    render(<RootWrapper />);

    await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
    simulatePostMessageEvent(messageTypes.deleteXBlock, { usageId });
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Delete/i }));

    expect(await screen.findByTestId('saving-error-alert')).toBeInTheDocument();
    expect(axiosMock.history.delete).toHaveLength(1);
  });

  it('updates course unit sidebar after receiving refreshPositions message', async () => {
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: false,
    });
    render(<RootWrapper />);

    const xblocksIframe = await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
    expect(xblocksIframe).toBeInTheDocument();
    simulatePostMessageEvent(messageTypes.refreshPositions);

    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          has_changes: true,
          published_by: userName,
        },
      });

    const courseUnitSidebar = await screen.findByTestId('course-unit-sidebar');
    expect(
      within(courseUnitSidebar).getByText(legacySidebarMessages.sidebarTitleDraftUnpublishedChanges.defaultMessage),
    ).toBeInTheDocument();
    expect(
      within(courseUnitSidebar).getByText(legacySidebarMessages.releaseStatusTitle.defaultMessage),
    ).toBeInTheDocument();
    expect(
      within(courseUnitSidebar).queryByRole('button', {
        name: legacySidebarMessages.actionButtonPublishTitle.defaultMessage,
      }),
    ).toBeInTheDocument();
  });

  it('checks whether xblock is removed when the corresponding delete button is clicked and the sidebar is the updated', async () => {
    const user = userEvent.setup();
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: false,
    });
    render(<RootWrapper />);

    const iframe = await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
    expect(iframe).toHaveAttribute(
      'aria-label',
      xblockContainerIframeMessages.xblockIframeLabel.defaultMessage
        .replace('{xblockCount}', courseVerticalChildrenMock.children.length.toString()),
    );

    simulatePostMessageEvent(messageTypes.deleteXBlock, {
      usageId: courseVerticalChildrenMock.children[0].block_id,
    });

    expect(await screen.findByText(/Delete this component?/i)).toBeInTheDocument();
    expect(await screen.findByText(/Deleting this component is permanent and cannot be undone./i)).toBeInTheDocument();

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeInTheDocument();

    // Find the Cancel and Delete buttons within the iframe by their specific classes
    const cancelButton = await within(dialog).findByRole('button', { name: /Cancel/i });
    const deleteButton = await within(dialog).findByRole('button', { name: /Delete/i });

    expect(cancelButton).toBeInTheDocument();

    simulatePostMessageEvent(messageTypes.deleteXBlock, {
      usageId: courseVerticalChildrenMock.children[0].block_id,
    });

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    axiosMock
      .onDelete(getXBlockBaseApiUrl(courseVerticalChildrenMock.children[0].block_id))
      .reply(200, { dummy: 'value' });
    await user.click(deleteButton);
    await waitFor(() => expect(axiosMock.history.delete.length).toBe(1));

    axiosMock
      .onPost(getXBlockBaseApiUrl(mockBlockId), {
        publish: PUBLISH_TYPES.makePublic,
      })
      .reply(200, { dummy: 'value' });
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          visibility_state: UNIT_VISIBILITY_STATES.live,
          has_changes: false,
          published_by: userName,
        },
      });
    const publishBtn = await screen.findByRole('button', { name: /Publish/ });
    await user.click(publishBtn);

    // check if the sidebar status is Published and Live
    expect(
      await screen.findByText(
        legacySidebarMessages.sidebarTitlePublishedAndLive.defaultMessage,
      ),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(
        unitInfoMessages.publishLastPublished.defaultMessage
          .replace('{publishedOn}', courseSectionVerticalMock.xblock_info.published_on)
          .replace('{publishedBy}', userName),
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', {
      name: legacySidebarMessages.actionButtonPublishTitle.defaultMessage,
    })).not.toBeInTheDocument();
    expect(await screen.findByText(unitDisplayName)).toBeInTheDocument();

    const updatedCourseVerticalChildren = courseVerticalChildrenMock.children.filter(
      child => child.block_id !== courseVerticalChildrenMock.children[0].block_id,
    );

    axiosMock
      .onGet(getCourseVerticalChildrenApiUrl(mockBlockId))
      .reply(200, {
        children: updatedCourseVerticalChildren,
        isPublished: false,
        canPasteComponent: true,
      });
    await loadCourseVerticalChildren(queryClient, mockBlockId);

    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, courseSectionVerticalMock);
    await loadCourseSectionVertical(queryClient, mockBlockId);

    expect(
      await screen.findByTitle(
        xblockContainerIframeMessages.xblockIframeTitle.defaultMessage,
      ),
    ).toHaveAttribute(
      'aria-label',
      xblockContainerIframeMessages.xblockIframeLabel.defaultMessage
        .replace('{xblockCount}', updatedCourseVerticalChildren.length.toString()),
    );
    // after removing the xblock, the sidebar status changes to Draft (unpublished changes)
    expect(
      await screen.findByText(
        legacySidebarMessages.sidebarTitleDraftUnpublishedChanges.defaultMessage,
      ),
    ).toBeInTheDocument();
    expect(await screen.findByText(legacySidebarMessages.releaseStatusTitle.defaultMessage)).toBeInTheDocument();
    expect(await screen.findByText(unitInfoMessages.visibilityVisibleToTitle.defaultMessage)).toBeInTheDocument();
    expect(await screen.findByText(unitInfoMessages.visibilityCheckboxTitle.defaultMessage)).toBeInTheDocument();
    expect(await screen.findByText(legacySidebarMessages.actionButtonPublishTitle.defaultMessage)).toBeInTheDocument();
    expect(
      await screen.findByText(
        legacySidebarMessages.actionButtonDiscardChangesTitle.defaultMessage,
      ),
    ).toBeInTheDocument();
    expect(await screen.findByText(courseSectionVerticalMock.xblock_info.release_date)).toBeInTheDocument();
    expect(
      await screen.findByText(
        unitInfoMessages.publishInfoDraftSaved.defaultMessage
          .replace('{editedOn}', courseSectionVerticalMock.xblock_info.edited_on)
          .replace('{editedBy}', courseSectionVerticalMock.xblock_info.edited_by),
      ),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(
        legacySidebarMessages.releaseInfoWithSection.defaultMessage
          .replace('{sectionName}', courseSectionVerticalMock.xblock_info.release_date_from),
      ),
    ).toBeInTheDocument();
  });

  it('checks if the xblock unlink is called when the corresponding unlink button is clicked', async () => {
    render(<RootWrapper />);
    const usageId = courseVerticalChildrenMock.children[0].block_id;
    axiosMock
      .onDelete(getDownstreamApiUrl(usageId))
      .reply(200);

    await waitFor(() => {
      const iframe = screen.getByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
      expect(iframe).toBeInTheDocument();
    });

    simulatePostMessageEvent(messageTypes.unlinkXBlock, {
      usageId,
    });
    expect(await screen.findByText(/Unlink this component?/i)).toBeInTheDocument();

    const dialog = await screen.findByRole('dialog');
    // Find the Unlink button
    const unlinkButton = await within(dialog).findByRole('button', { name: /confirm unlink/i });
    expect(unlinkButton).toBeInTheDocument();
    fireEvent.click(unlinkButton);

    await waitFor(() => {
      expect(axiosMock.history.delete.length).toBe(1);
    });
    expect(axiosMock.history.delete[0].url).toBe(getDownstreamApiUrl(usageId));
  });

  it('checks if xblock is a duplicate when the corresponding duplicate button is clicked and if the sidebar status is updated', async () => {
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: false,
    });
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          visibility_state: UNIT_VISIBILITY_STATES.live,
          has_changes: false,
          published_by: userName,
        },
      });

    render(<RootWrapper />);

    axiosMock
      .onPost(postXBlockBaseApiUrl())
      .replyOnce(200, { locator: '1234567890' });

    axiosMock
      .onPost(getCourseItemApiUrl(mockBlockId), {
        publish: PUBLISH_TYPES.makePublic,
      })
      .reply(200, { dummy: 'value' });

    const iframe = await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
    expect(iframe).toHaveAttribute(
      'aria-label',
      xblockContainerIframeMessages.xblockIframeLabel.defaultMessage
        .replace('{xblockCount}', courseVerticalChildrenMock.children.length.toString()),
    );

    // check if the sidebar status is Published and Live
    expect(
      await screen.findByText(legacySidebarMessages.sidebarTitlePublishedAndLive.defaultMessage),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(
        unitInfoMessages.publishLastPublished.defaultMessage
          .replace('{publishedOn}', courseSectionVerticalMock.xblock_info.published_on)
          .replace('{publishedBy}', userName),
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: legacySidebarMessages.actionButtonPublishTitle.defaultMessage })).not
      .toBeInTheDocument();
    expect(await screen.findByText(unitDisplayName)).toBeInTheDocument();

    const updatedCourseVerticalChildren = [
      ...courseVerticalChildrenMock.children,
      {
        name: 'New Cloned XBlock',
        block_id: '1234567890',
        block_type: 'drag-and-drop-v2',
        user_partition_info: {
          selectable_partitions: [],
          selected_partition_index: -1,
          selected_groups_label: '',
        },
      },
    ];
    axiosMock
      .onGet(getCourseVerticalChildrenApiUrl(mockBlockId))
      .reply(200, {
        ...courseVerticalChildrenMock,
        children: updatedCourseVerticalChildren,
      });

    simulatePostMessageEvent(messageTypes.duplicateXBlock, {
      id: courseVerticalChildrenMock.children[0].block_id,
    });

    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, courseSectionVerticalMock);

    const xblockIframe = await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
    expect(xblockIframe).toHaveAttribute(
      'aria-label',
      xblockContainerIframeMessages.xblockIframeLabel.defaultMessage
        .replace('{xblockCount}', updatedCourseVerticalChildren.length.toString()),
    );

    // after duplicate the xblock, the sidebar status changes to Draft (unpublished changes)
    expect(
      await screen.findByText(
        legacySidebarMessages.sidebarTitleDraftUnpublishedChanges.defaultMessage,
      ),
    ).toBeInTheDocument();
    expect(await screen.findByText(legacySidebarMessages.releaseStatusTitle.defaultMessage)).toBeInTheDocument();
    expect(await screen.findByText(unitInfoMessages.visibilityVisibleToTitle.defaultMessage)).toBeInTheDocument();
    expect(await screen.findByText(unitInfoMessages.visibilityCheckboxTitle.defaultMessage)).toBeInTheDocument();
    expect(await screen.findByText(legacySidebarMessages.actionButtonPublishTitle.defaultMessage)).toBeInTheDocument();
    expect(
      await screen.findByText(legacySidebarMessages.actionButtonDiscardChangesTitle.defaultMessage),
    ).toBeInTheDocument();
    expect(await screen.findByText(courseSectionVerticalMock.xblock_info.release_date)).toBeInTheDocument();
    expect(
      await screen.findByText(
        unitInfoMessages.publishInfoDraftSaved.defaultMessage
          .replace('{editedOn}', courseSectionVerticalMock.xblock_info.edited_on)
          .replace('{editedBy}', courseSectionVerticalMock.xblock_info.edited_by),
      ),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(
        legacySidebarMessages.releaseInfoWithSection.defaultMessage
          .replace('{sectionName}', courseSectionVerticalMock.xblock_info.release_date_from),
      ),
    ).toBeInTheDocument();
  });

  it('tells the iframe about every copy as soon as it is made, before the unit is refetched', async () => {
    render(<RootWrapper />);
    const iframe = await screen.findByTitle(
      xblockContainerIframeMessages.xblockIframeTitle.defaultMessage,
    ) as HTMLIFrameElement;
    const postMessage = jest.spyOn(iframe.contentWindow!, 'postMessage');

    axiosMock
      .onPost(postXBlockBaseApiUrl())
      .replyOnce(200, { courseKey: courseId, locator: 'copy-a' })
      .onPost(postXBlockBaseApiUrl())
      .replyOnce(200, { courseKey: courseId, locator: 'copy-b' });
    // The unit is never refetched
    axiosMock.onGet(getCourseSectionVerticalApiUrl(mockBlockId)).reply(() => new Promise(() => {}));
    axiosMock.onGet(getCourseVerticalChildrenApiUrl(mockBlockId)).reply(() => new Promise(() => {}));

    // Duplicate two components, the second before the first is done
    simulatePostMessageEvent(messageTypes.duplicateXBlock, {
      usageId: courseVerticalChildrenMock.children[0].block_id,
    });
    simulatePostMessageEvent(messageTypes.duplicateXBlock, {
      usageId: courseVerticalChildrenMock.children[1].block_id,
    });

    await waitFor(() => {
      expect(postMessage).toHaveBeenCalledWith({
        type: messageTypes.completeXBlockDuplicating,
        payload: { courseKey: courseId, locator: 'copy-a' },
      }, getCmsOrigin());
      expect(postMessage).toHaveBeenCalledWith({
        type: messageTypes.completeXBlockDuplicating,
        payload: { courseKey: courseId, locator: 'copy-b' },
      }, getCmsOrigin());
    });
    expect(axiosMock.history.post).toHaveLength(2);
  });

  it('handles CourseUnit header action buttons', async () => {
    const user = userEvent.setup();
    const { open } = window;
    window.open = jest.fn();
    render(<RootWrapper />);
    const {
      draft_preview_link: draftPreviewLink,
      published_preview_link: publishedPreviewLink,
    } = courseSectionVerticalMock;

    const viewLiveButton = await screen.findByRole('button', {
      name: headerNavigationsMessages.viewLiveButton.defaultMessage,
    });
    await user.click(viewLiveButton);
    expect(window.open).toHaveBeenCalled();
    expect(window.open).toHaveBeenCalledWith(publishedPreviewLink, '_blank');

    const previewButton = await screen.findByRole('button', {
      name: headerNavigationsMessages.previewButton.defaultMessage,
    });
    await user.click(previewButton);
    expect(window.open).toHaveBeenCalled();
    expect(window.open).toHaveBeenCalledWith(draftPreviewLink, '_blank');

    window.open = open;
  });

  it('checks courseUnit title changing when edit query is successfully', async () => {
    const user = userEvent.setup();
    render(<RootWrapper />);
    const newDisplayName = `${unitDisplayName} new`;

    axiosMock
      .onPost(getXBlockBaseApiUrl(mockBlockId), {
        metadata: {
          display_name: newDisplayName,
        },
      })
      .reply(200, { dummy: 'value' });
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          metadata: {
            display_name: newDisplayName,
          },
        },
      });
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          display_name: newDisplayName,
        },
        xblock: {
          ...courseSectionVerticalMock.xblock,
          display_name: newDisplayName,
        },
      });

    const unitHeaderTitle = await screen.findByTestId('unit-header-title');
    const editTitleButton = await within(unitHeaderTitle)
      .findByRole('button', { name: headerTitleMessages.altButtonEdit.defaultMessage });
    let titleEditField = within(unitHeaderTitle)
      .queryByRole('textbox', { name: headerTitleMessages.ariaLabelButtonEdit.defaultMessage });
    expect(titleEditField).not.toBeInTheDocument();
    await user.click(editTitleButton);

    titleEditField = screen.getByRole('textbox', { name: headerTitleMessages.ariaLabelButtonEdit.defaultMessage });

    await user.clear(titleEditField);
    await user.type(titleEditField, newDisplayName);
    await user.tab();

    expect(titleEditField).toHaveValue(newDisplayName);

    titleEditField = screen.queryByRole('textbox', { name: headerTitleMessages.ariaLabelButtonEdit.defaultMessage });
    titleEditField = screen.queryByRole('textbox', { name: headerTitleMessages.ariaLabelButtonEdit.defaultMessage });
    expect(titleEditField).not.toBeInTheDocument();
    expect(await screen.findByText(newDisplayName)).toBeInTheDocument();
  });

  it('doesn\'t handle creating xblock and displays an error message', async () => {
    const user = userEvent.setup();
    const { courseKey, locator } = courseCreateXblockMock;
    axiosMock
      .onPost(postXBlockBaseApiUrl(), { type: 'video', category: 'video', parent_locator: mockBlockId })
      .reply(500, {});
    render(<RootWrapper />);

    const videoButton = await screen.findByRole('button', {
      name: new RegExp(`${addComponentMessages.buttonText.defaultMessage} Video`, 'i'),
    });

    await user.click(videoButton);
    expect(mockedUsedNavigate).not.toHaveBeenCalledWith(`/course/${courseKey}/editor/video/${locator}`);
  });

  it('handle creating Problem xblock and showing editor modal', async () => {
    const user = userEvent.setup();
    axiosMock
      .onPost(postXBlockBaseApiUrl(), { type: 'problem', category: 'problem', parent_locator: mockBlockId })
      .reply(200, courseCreateXblockMock);
    render(<RootWrapper />);

    axiosMock
      .onPost(getXBlockBaseApiUrl(mockBlockId), {
        publish: PUBLISH_TYPES.makePublic,
      })
      .reply(200, { dummy: 'value' });
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          visibility_state: UNIT_VISIBILITY_STATES.live,
          has_changes: false,
          published_by: userName,
        },
      });
    const updatedCourseVerticalChildren = [
      ...courseVerticalChildrenMock.children,
      {
        name: 'Copy XBlock',
        block_id: '1234567890',
        block_type: 'drag-and-drop-v2',
        user_partition_info: {
          selectable_partitions: [],
          selected_partition_index: -1,
          selected_groups_label: '',
        },
      },
    ];

    axiosMock
      .onGet(getCourseVerticalChildrenApiUrl(mockBlockId))
      .reply(200, {
        ...courseVerticalChildrenMock,
        children: updatedCourseVerticalChildren,
      });

    const publishBtn = await screen.findByRole('button', { name: /Publish/ });
    await user.click(publishBtn);

    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, courseSectionVerticalMock);

    const problemButton = await screen.findByRole('button', {
      name: new RegExp(`problem ${addComponentMessages.buttonText.defaultMessage} Problem`, 'i'),
      hidden: true,
    });

    await user.click(problemButton);

    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, courseSectionVerticalMock);

    // after creating problem xblock, the sidebar status changes to Draft (unpublished changes)
    expect(
      await screen.findByText(
        legacySidebarMessages.sidebarTitleDraftUnpublishedChanges.defaultMessage,
      ),
    ).toBeInTheDocument();
    expect(await screen.findByText(legacySidebarMessages.releaseStatusTitle.defaultMessage)).toBeInTheDocument();
    expect(await screen.findByText(unitInfoMessages.visibilityVisibleToTitle.defaultMessage)).toBeInTheDocument();
    expect(await screen.findByText(unitInfoMessages.visibilityCheckboxTitle.defaultMessage)).toBeInTheDocument();
    expect(await screen.findByText(legacySidebarMessages.actionButtonPublishTitle.defaultMessage)).toBeInTheDocument();
    expect(
      await screen.findByText(legacySidebarMessages.actionButtonDiscardChangesTitle.defaultMessage),
    ).toBeInTheDocument();
    expect(await screen.findByText(courseSectionVerticalMock.xblock_info.release_date)).toBeInTheDocument();
    expect(
      await screen.findByText(
        unitInfoMessages.publishInfoDraftSaved.defaultMessage
          .replace('{editedOn}', courseSectionVerticalMock.xblock_info.edited_on)
          .replace('{editedBy}', courseSectionVerticalMock.xblock_info.edited_by),
      ),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(
        legacySidebarMessages.releaseInfoWithSection.defaultMessage
          .replace('{sectionName}', courseSectionVerticalMock.xblock_info.release_date_from),
      ),
    ).toBeInTheDocument();
  });

  it('correct addition of a new course unit after click on the "Add new unit" button', async () => {
    const user = userEvent.setup();
    render(<RootWrapper />);
    let units: HTMLElement[] | null = null;
    const updatedCourseSectionVerticalData = cloneDeep(courseSectionVerticalMock);
    const updatedAncestorsChild = updatedCourseSectionVerticalData.xblock_info.ancestor_info.ancestors[0];
    set(updatedCourseSectionVerticalData, 'xblock_info.ancestor_info.ancestors[0].child_info.children', [
      ...updatedAncestorsChild.child_info!.children,
      courseUnitMock,
    ]);

    await waitFor(async () => {
      units = screen.getAllByTestId('course-unit-btn');
      const courseUnits = courseSectionVerticalMock.xblock_info.ancestor_info.ancestors[0].child_info!.children;
      expect(units).toHaveLength(courseUnits.length);
    });

    axiosMock
      .onPost(postXBlockBaseApiUrl(), { parent_locator: mockBlockId, category: 'vertical', display_name: 'Unit' })
      .reply(200, { dummy: 'value' });
    axiosMock.reset();
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...updatedCourseSectionVerticalData,
      });

    await loadCourseSectionVertical(queryClient, mockBlockId);

    const addNewUnitBtn = screen.getByRole('button', { name: courseSequenceMessages.newUnitBtnText.defaultMessage });
    units = screen.getAllByTestId('course-unit-btn');
    const updatedCourseUnits = updatedCourseSectionVerticalData
      .xblock_info.ancestor_info.ancestors[0].child_info!.children;

    await user.click(addNewUnitBtn);
    expect(units.length).toEqual(updatedCourseUnits.length);
    expect(mockedUsedNavigate).toHaveBeenCalled();
    expect(mockedUsedNavigate)
      .toHaveBeenCalledWith(`/course/${courseId}/container/${mockBlockId}/${updatedAncestorsChild.id}`, {
        replace: true,
        preventScrollReset: true,
      });
  });

  it('opens the new unit, with its title ready to edit, after adding a unit', async () => {
    const user = userEvent.setup();
    axiosMock
      .onPost(postXBlockBaseApiUrl(), { parent_locator: sequenceId, category: 'vertical', display_name: 'Unit' })
      .reply(200, courseCreateXblockMock);
    render(<RootWrapper />);

    await user.click(await screen.findByRole('button', { name: courseSequenceMessages.newUnitBtnText.defaultMessage }));

    await waitFor(() => {
      expect(mockedUsedNavigate).toHaveBeenCalledWith(
        `/course/${courseCreateXblockMock.courseKey}/container/${courseCreateXblockMock.locator}/${sequenceId}`,
        courseId,
      );
    });
    expect(
      await screen.findByRole('textbox', { name: headerTitleMessages.ariaLabelButtonEdit.defaultMessage }),
    ).toBeInTheDocument();
  });

  it('Show or hide new unit button based on parent sequence childAddable action', async () => {
    render(<RootWrapper />);
    // The new unit button should be visible when childAddable is true
    await screen.findByRole('button', { name: courseSequenceMessages.newUnitBtnText.defaultMessage });

    const updatedCourseSectionVerticalData = cloneDeep(courseSectionVerticalMock);
    // Set childAddable to false for sequence i.e. current units parent.
    set(updatedCourseSectionVerticalData, 'xblock_info.ancestor_info.ancestors[0].actions.childAddable', false);
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...updatedCourseSectionVerticalData,
      });
    cleanup(); // clear the first render before we create the second.
    render(<RootWrapper />);
    // to wait for loading
    await screen.findByTestId('unit-header-title');
    // The new unit button should not be visible when childAddable is false
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: courseSequenceMessages.newUnitBtnText.defaultMessage }),
      ).not.toBeInTheDocument()
    );
  });

  it('the sequence unit is updated after changing the unit header', async () => {
    const user = userEvent.setup();
    render(<RootWrapper />);
    const updatedCourseSectionVerticalData = cloneDeep(courseSectionVerticalMock);
    const updatedAncestorsChild = updatedCourseSectionVerticalData.xblock_info.ancestor_info.ancestors[0];
    set(updatedCourseSectionVerticalData, 'xblock_info.ancestor_info.ancestors[0].child_info.children', [
      ...updatedAncestorsChild.child_info!.children,
      courseUnitMock,
    ]);

    const newDisplayName = `${unitDisplayName} new`;

    axiosMock
      .onPost(getXBlockBaseApiUrl(mockBlockId), {
        metadata: {
          display_name: newDisplayName,
        },
      })
      .reply(200, { dummy: 'value' })
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          metadata: {
            display_name: newDisplayName,
          },
        },
      })
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...updatedCourseSectionVerticalData,
      });

    await loadCourseSectionVertical(queryClient, mockBlockId);

    const unitHeaderTitle = screen.getByTestId('unit-header-title');

    const editTitleButton = await within(unitHeaderTitle).findByRole('button', {
      name: headerTitleMessages.altButtonEdit.defaultMessage,
    });
    await user.click(editTitleButton);

    const titleEditField = within(unitHeaderTitle).getByRole('textbox', {
      name: headerTitleMessages.ariaLabelButtonEdit.defaultMessage,
    });

    await user.clear(titleEditField);
    await user.type(titleEditField, newDisplayName);
    await user.tab();

    await waitFor(async () => {
      const units = screen.getAllByTestId('course-unit-btn');
      expect(units.some(unit => unit.title === newDisplayName)).toBe(true);
    });
  });

  it('handles creating Video xblock and showing editor modal using videogalleryflow', async () => {
    const user = userEvent.setup();
    const waffleSpy = mockWaffleFlags({ useVideoGalleryFlow: true });

    axiosMock
      .onPost(postXBlockBaseApiUrl(), { type: 'video', category: 'video', parent_locator: mockBlockId })
      .reply(200, courseCreateXblockMock);
    render(<RootWrapper />);

    const publishButton = await screen.findByRole('button', {
      name: legacySidebarMessages.actionButtonPublishTitle.defaultMessage,
    });
    await user.click(publishButton);

    axiosMock
      .onPost(getXBlockBaseApiUrl(mockBlockId), {
        publish: PUBLISH_TYPES.makePublic,
      })
      .reply(200, { dummy: 'value' });
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          visibility_state: UNIT_VISIBILITY_STATES.live,
          has_changes: false,
          published_by: userName,
        },
      });

    await user.click(publishButton);

    await waitFor(() => {
      // check if the sidebar status is Published and Live
      expect(screen.getByText(legacySidebarMessages.sidebarTitlePublishedAndLive.defaultMessage)).toBeInTheDocument();
    });

    expect(screen.getByText(
      unitInfoMessages.publishLastPublished.defaultMessage
        .replace('{publishedOn}', courseSectionVerticalMock.xblock_info.published_on)
        .replace('{publishedBy}', userName),
    )).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: legacySidebarMessages.actionButtonPublishTitle.defaultMessage })).not
      .toBeInTheDocument();

    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, courseSectionVerticalMock);

    const videoButton = screen.getByRole('button', {
      name: new RegExp(`${addComponentMessages.buttonText.defaultMessage} Video`, 'i'),
      hidden: true,
    });

    await user.click(videoButton);

    // after creating video xblock, the sidebar status changes to Draft (unpublished changes)
    expect(
      await screen.findByText(
        legacySidebarMessages.sidebarTitleDraftUnpublishedChanges.defaultMessage,
      ),
    ).toBeInTheDocument();
    expect(await screen.findByText(legacySidebarMessages.releaseStatusTitle.defaultMessage)).toBeInTheDocument();
    expect(await screen.findByText(unitInfoMessages.visibilityVisibleToTitle.defaultMessage)).toBeInTheDocument();
    expect(await screen.findByText(unitInfoMessages.visibilityCheckboxTitle.defaultMessage)).toBeInTheDocument();
    expect(await screen.findByText(legacySidebarMessages.actionButtonPublishTitle.defaultMessage)).toBeInTheDocument();
    expect(
      await screen.findByText(legacySidebarMessages.actionButtonDiscardChangesTitle.defaultMessage),
    ).toBeInTheDocument();
    expect(await screen.findByText(courseSectionVerticalMock.xblock_info.release_date)).toBeInTheDocument();
    expect(
      await screen.findByText(
        unitInfoMessages.publishInfoDraftSaved.defaultMessage
          .replace('{editedOn}', courseSectionVerticalMock.xblock_info.edited_on)
          .replace('{editedBy}', courseSectionVerticalMock.xblock_info.edited_by),
      ),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(
        legacySidebarMessages.releaseInfoWithSection.defaultMessage
          .replace('{sectionName}', courseSectionVerticalMock.xblock_info.release_date_from),
      ),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', {
        name: /add video to your course/i,
        hidden: true,
      }),
    ).toBeInTheDocument();

    waffleSpy.mockRestore();
  });

  it('handles creating Video xblock and showing editor modal', async () => {
    axiosMock
      .onPost(postXBlockBaseApiUrl(), { type: 'video', category: 'video', parent_locator: mockBlockId })
      .reply(200, courseCreateXblockMock);
    const user = userEvent.setup();
    render(<RootWrapper />);

    await user.click(
      await screen.findByRole('button', { name: legacySidebarMessages.actionButtonPublishTitle.defaultMessage }),
    );

    axiosMock
      .onPost(getXBlockBaseApiUrl(mockBlockId), {
        publish: PUBLISH_TYPES.makePublic,
      })
      .reply(200, { dummy: 'value' });
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          visibility_state: UNIT_VISIBILITY_STATES.live,
          has_changes: false,
          published_by: userName,
        },
      });

    const publishButton = await screen.findByRole('button', {
      name: legacySidebarMessages.actionButtonPublishTitle.defaultMessage,
    });
    await user.click(publishButton);

    // check if the sidebar status is Published and Live
    expect(
      await screen.findByText(legacySidebarMessages.sidebarTitlePublishedAndLive.defaultMessage),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(
        unitInfoMessages.publishLastPublished.defaultMessage
          .replace('{publishedOn}', courseSectionVerticalMock.xblock_info.published_on)
          .replace('{publishedBy}', userName),
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: legacySidebarMessages.actionButtonPublishTitle.defaultMessage })).not
      .toBeInTheDocument();

    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, courseSectionVerticalMock);

    const videoButton = await screen.findByRole('button', {
      name: new RegExp(`${addComponentMessages.buttonText.defaultMessage} Video`, 'i'),
      hidden: true,
    });
    await user.click(videoButton);

    await user.click(videoButton);

    /** TODO -- fix this test.
    await waitFor(() => {
      expect(getByRole('textbox', { name: /paste your video id or url/i })).toBeInTheDocument();
    });
    */

    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, courseSectionVerticalMock);

    // after creating video xblock, the sidebar status changes to Draft (unpublished changes)
    expect(
      await screen.findByText(
        legacySidebarMessages.sidebarTitleDraftUnpublishedChanges.defaultMessage,
      ),
    ).toBeInTheDocument();
    expect(await screen.findByText(legacySidebarMessages.releaseStatusTitle.defaultMessage)).toBeInTheDocument();
    expect(await screen.findByText(unitInfoMessages.visibilityVisibleToTitle.defaultMessage)).toBeInTheDocument();
    expect(await screen.findByText(unitInfoMessages.visibilityCheckboxTitle.defaultMessage)).toBeInTheDocument();
    expect(await screen.findByText(legacySidebarMessages.actionButtonPublishTitle.defaultMessage)).toBeInTheDocument();
    expect(
      await screen.findByText(legacySidebarMessages.actionButtonDiscardChangesTitle.defaultMessage),
    ).toBeInTheDocument();
    expect(await screen.findByText(courseSectionVerticalMock.xblock_info.release_date)).toBeInTheDocument();
    expect(
      await screen.findByText(
        unitInfoMessages.publishInfoDraftSaved.defaultMessage
          .replace('{editedOn}', courseSectionVerticalMock.xblock_info.edited_on)
          .replace('{editedBy}', courseSectionVerticalMock.xblock_info.edited_by),
      ),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(
        legacySidebarMessages.releaseInfoWithSection.defaultMessage
          .replace('{sectionName}', courseSectionVerticalMock.xblock_info.release_date_from),
      ),
    ).toBeInTheDocument();
  });

  it('renders course unit details for a draft with unpublished changes', async () => {
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: false,
    });
    render(<RootWrapper />);

    await waitFor(() => {
      expect(screen.getByText(
        legacySidebarMessages.sidebarTitleDraftUnpublishedChanges.defaultMessage,
      )).toBeInTheDocument();
      expect(screen.getByText(legacySidebarMessages.releaseStatusTitle.defaultMessage)).toBeInTheDocument();
      expect(screen.getByText(unitInfoMessages.visibilityVisibleToTitle.defaultMessage)).toBeInTheDocument();
      expect(screen.getByText(unitInfoMessages.visibilityCheckboxTitle.defaultMessage)).toBeInTheDocument();
      expect(screen.getByText(legacySidebarMessages.actionButtonPublishTitle.defaultMessage)).toBeInTheDocument();
      expect(screen.getByText(
        legacySidebarMessages.actionButtonDiscardChangesTitle.defaultMessage,
      )).toBeInTheDocument();
      expect(screen.getByText(courseSectionVerticalMock.xblock_info.release_date)).toBeInTheDocument();
      expect(screen.getByText(
        unitInfoMessages.publishInfoDraftSaved.defaultMessage
          .replace('{editedOn}', courseSectionVerticalMock.xblock_info.edited_on)
          .replace('{editedBy}', courseSectionVerticalMock.xblock_info.edited_by),
      )).toBeInTheDocument();
      expect(screen.getByText(
        legacySidebarMessages.releaseInfoWithSection.defaultMessage
          .replace('{sectionName}', courseSectionVerticalMock.xblock_info.release_date_from),
      )).toBeInTheDocument();
    });
  });

  it('renders course unit details in the sidebar', async () => {
    render(<RootWrapper />);
    const courseUnitLocationId = extractCourseUnitId(courseSectionVerticalMock.xblock_info.id);

    await waitFor(() => {
      expect(screen.getByText(legacySidebarMessages.sidebarHeaderUnitLocationTitle.defaultMessage)).toBeInTheDocument();
      expect(screen.getByText(legacySidebarMessages.unitLocationTitle.defaultMessage)).toBeInTheDocument();
      expect(screen.getByText(courseUnitLocationId)).toBeInTheDocument();
      expect(screen.getByText(legacySidebarMessages.unitLocationDescription.defaultMessage
        .replace('{id}', courseUnitLocationId))).toBeInTheDocument();
    });
  });

  it('should display a warning alert for unpublished course unit version', async () => {
    render(<RootWrapper />);

    await waitFor(() => {
      const unpublishedAlert = screen.getAllByRole('alert').find(
        (el) => el.classList.contains('alert-content'),
      );
      expect(unpublishedAlert).toHaveTextContent(messages.alertUnpublishedVersion.defaultMessage);
      expect(unpublishedAlert).toHaveClass('alert-warning');
    });
  });

  it('should not display an unpublished alert for a course unit with explicit staff lock and unpublished status', async () => {
    render(<RootWrapper />);

    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          currently_visible_to_students: false,
        },
      });

    await loadCourseSectionVertical(queryClient, mockBlockId);

    await waitFor(() => {
      const alert = screen.queryAllByRole('alert').find(
        (el) => el.classList.contains('alert-content'),
      );
      expect(alert).toBeUndefined();
    });
  });

  it('should toggle visibility from sidebar and update course unit state accordingly', async () => {
    const user = userEvent.setup();
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: false,
    });
    render(<RootWrapper />);
    const courseUnitSidebar = await screen.findByTestId('course-unit-sidebar');

    const draftUnpublishedChangesHeading = await within(courseUnitSidebar)
      .findByText(legacySidebarMessages.sidebarTitleDraftUnpublishedChanges.defaultMessage);
    expect(draftUnpublishedChangesHeading).toBeInTheDocument();

    const visibilityCheckbox = await within(courseUnitSidebar)
      .findByLabelText(unitInfoMessages.visibilityCheckboxTitle.defaultMessage);
    expect(visibilityCheckbox).not.toBeChecked();

    axiosMock
      .onPost(getXBlockBaseApiUrl(mockBlockId), {
        publish: PUBLISH_TYPES.republish,
        metadata: { visible_to_staff_only: true },
      })
      .reply(200, { dummy: 'value' });
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          visibility_state: UNIT_VISIBILITY_STATES.staffOnly,
          has_explicit_staff_lock: true,
        },
      });

    await user.click(visibilityCheckbox);

    await waitFor(async () => {
      expect(visibilityCheckbox).toBeChecked();
    });
    expect(
      within(courseUnitSidebar)
        .getByText(legacySidebarMessages.sidebarTitleVisibleToStaffOnly.defaultMessage),
    ).toBeInTheDocument();
    expect(
      within(courseUnitSidebar)
        .getByText(unitInfoMessages.visibilityStaffOnlyTitle.defaultMessage),
    ).toBeInTheDocument();

    await user.click(visibilityCheckbox);

    const modalNotification = screen.getByRole('dialog');
    const makeVisibilityBtn = within(modalNotification).getByRole('button', {
      name: unitInfoMessages.modalMakeVisibilityActionButtonText.defaultMessage,
    });
    const cancelBtn = within(modalNotification).getByRole('button', {
      name: unitInfoMessages.modalMakeVisibilityCancelButtonText.defaultMessage,
    });
    const headingElement = within(modalNotification).getByRole('heading', {
      name: unitInfoMessages.modalMakeVisibilityTitle.defaultMessage,
    });

    expect(makeVisibilityBtn).toBeInTheDocument();
    expect(cancelBtn).toBeInTheDocument();
    expect(headingElement).toBeInTheDocument();
    expect(headingElement).toHaveClass('pgn__modal-title');
    expect(
      within(modalNotification)
        .getByText(unitInfoMessages.modalMakeVisibilityDescription.defaultMessage),
    ).toBeInTheDocument();

    await user.click(makeVisibilityBtn);

    axiosMock
      .onPost(getXBlockBaseApiUrl(mockBlockId), {
        publish: PUBLISH_TYPES.republish,
        metadata: { visible_to_staff_only: null },
      })
      .reply(200, { dummy: 'value' });
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, courseSectionVerticalMock);

    await user.click(visibilityCheckbox);

    await user.click(
      await within(await screen.findByRole('dialog')).findByRole('button', {
        name: unitInfoMessages.modalMakeVisibilityActionButtonText.defaultMessage,
      }),
    );

    await waitFor(async () => {
      expect(visibilityCheckbox).not.toBeChecked();
    });
    expect(draftUnpublishedChangesHeading).toBeInTheDocument();
  });

  it('should publish course unit after click on the "Publish" button', async () => {
    const user = userEvent.setup();
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: false,
    });
    render(<RootWrapper />);
    let courseUnitSidebar;
    let publishBtn;

    await waitFor(async () => {
      courseUnitSidebar = screen.getByTestId('course-unit-sidebar');
      publishBtn = within(courseUnitSidebar).queryByRole('button', {
        name: legacySidebarMessages.actionButtonPublishTitle.defaultMessage,
      });
      expect(publishBtn).toBeInTheDocument();

      await user.click(publishBtn);
    });

    axiosMock
      .onPost(getXBlockBaseApiUrl(mockBlockId), {
        publish: PUBLISH_TYPES.makePublic,
      })
      .reply(200, { dummy: 'value' });
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          visibility_state: UNIT_VISIBILITY_STATES.live,
          has_changes: false,
          published_by: userName,
        },
      });

    const publishButton = await screen.findByRole('button', {
      name: legacySidebarMessages.actionButtonPublishTitle.defaultMessage,
    });
    await user.click(publishButton);

    expect(
      within(courseUnitSidebar)
        .getByText(legacySidebarMessages.sidebarTitlePublishedAndLive.defaultMessage),
    ).toBeInTheDocument();
    expect(
      within(courseUnitSidebar).getByText(
        unitInfoMessages.publishLastPublished.defaultMessage
          .replace('{publishedOn}', courseSectionVerticalMock.xblock_info.published_on)
          .replace('{publishedBy}', userName),
      ),
    ).toBeInTheDocument();
    expect(publishBtn).not.toBeInTheDocument();
  });

  it('should discard changes after click on the Discard changes button', async () => {
    const user = userEvent.setup();
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: false,
    });
    render(<RootWrapper />);
    let courseUnitSidebar;
    let discardChangesBtn;

    await waitFor(async () => {
      courseUnitSidebar = screen.getByTestId('course-unit-sidebar');

      const draftUnpublishedChangesHeading = within(courseUnitSidebar)
        .getByText(legacySidebarMessages.sidebarTitleDraftUnpublishedChanges.defaultMessage);
      expect(draftUnpublishedChangesHeading).toBeInTheDocument();
      discardChangesBtn = await within(courseUnitSidebar).findByRole('button', {
        name: legacySidebarMessages.actionButtonDiscardChangesTitle.defaultMessage,
      });
      expect(discardChangesBtn).toBeInTheDocument();

      await user.click(discardChangesBtn);

      const modalNotification = screen.getByRole('dialog');
      expect(modalNotification).toBeInTheDocument();
      expect(
        within(modalNotification)
          .getByText(unitInfoMessages.modalDiscardUnitChangesDescription.defaultMessage),
      ).toBeInTheDocument();
      expect(
        within(modalNotification)
          .getByText(unitInfoMessages.modalDiscardUnitChangesCancelButtonText.defaultMessage),
      ).toBeInTheDocument();
      const headingElement = within(modalNotification).getByRole('heading', {
        name: unitInfoMessages.modalDiscardUnitChangesTitle.defaultMessage,
      });
      expect(headingElement).toBeInTheDocument();
      expect(headingElement).toHaveClass('pgn__modal-title');
      const actionBtn = within(modalNotification).getByRole('button', {
        name: unitInfoMessages.modalDiscardUnitChangesActionButtonText.defaultMessage,
      });
      expect(actionBtn).toBeInTheDocument();

      await user.click(actionBtn);
    });

    axiosMock
      .onPost(getXBlockBaseApiUrl(mockBlockId), {
        publish: PUBLISH_TYPES.discardChanges,
      })
      .reply(200, { dummy: 'value' });
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          published: true,
          has_changes: false,
        },
      });

    await user.click(
      await screen.findByRole('button', {
        name: legacySidebarMessages.actionButtonDiscardChangesTitle.defaultMessage,
      }),
    );
    await user.click(
      await within(await screen.findByRole('dialog')).findByRole('button', {
        name: legacySidebarMessages.actionButtonDiscardChangesTitle.defaultMessage,
      }),
    );

    expect(
      await within(courseUnitSidebar)
        .findByText(legacySidebarMessages.sidebarTitlePublishedNotYetReleased.defaultMessage),
    ).toBeInTheDocument();
    expect(discardChangesBtn).not.toBeInTheDocument();
  });

  it('should toggle visibility from header configure modal and update course unit state accordingly', async () => {
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: false,
    });
    const user = userEvent.setup();
    render(<RootWrapper />);
    expect(
      await within(await screen.findByTestId('course-unit-sidebar'))
        .findByLabelText(unitInfoMessages.visibilityCheckboxTitle.defaultMessage),
    ).not.toBeChecked();

    const headerConfigureBtn = await screen.findByRole('button', { name: /settings/i });
    expect(headerConfigureBtn).toBeInTheDocument();

    await user.click(headerConfigureBtn);
    const configureModal = await screen.findByTestId('configure-modal');
    const restrictAccessSelect = await within(configureModal)
      .findByRole('combobox', { name: configureModalMessages.restrictAccessTo.defaultMessage });
    expect(
      await within(configureModal)
        .findByText(configureModalMessages.unitVisibility.defaultMessage),
    ).toBeInTheDocument();
    expect(
      await within(configureModal)
        .findByText(configureModalMessages.restrictAccessTo.defaultMessage),
    ).toBeInTheDocument();
    expect(restrictAccessSelect).toBeInTheDocument();
    expect(restrictAccessSelect).toHaveValue('-1');

    const modalVisibilityCheckbox = await within(configureModal)
      .findByRole('checkbox', { name: configureModalMessages.hideFromLearners.defaultMessage });
    expect(modalVisibilityCheckbox).not.toBeChecked();

    await user.click(modalVisibilityCheckbox);
    expect(modalVisibilityCheckbox).toBeChecked();

    await user.selectOptions(restrictAccessSelect, '0');
    const [, group1Checkbox] = await within(configureModal).findAllByRole('checkbox');

    await user.click(group1Checkbox);
    expect(group1Checkbox).toBeChecked();

    axiosMock
      .onPost(getXBlockBaseApiUrl(courseSectionVerticalMock.xblock_info.id), {
        publish: 'republish',
        metadata: { visible_to_staff_only: true, group_access: { 50: [2] }, discussion_enabled: true },
      })
      .reply(200, { dummy: 'value' });
    axiosMock
      .onGet(getCourseVerticalChildrenApiUrl(courseSectionVerticalMock.xblock_info.id))
      .reply(200, courseVerticalChildrenMock);
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(courseSectionVerticalMock.xblock_info.id))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          visibility_state: UNIT_VISIBILITY_STATES.staffOnly,
          has_explicit_staff_lock: true,
        },
      });

    const modalSaveBtn = await within(configureModal)
      .findByRole('button', { name: configureModalMessages.saveButton.defaultMessage });
    await user.click(modalSaveBtn);

    expect(
      await within(await screen.findByTestId('course-unit-sidebar'))
        .findByLabelText(unitInfoMessages.visibilityCheckboxTitle.defaultMessage),
    ).toBeChecked();
    expect(
      await within(await screen.findByTestId('course-unit-sidebar'))
        .findByText(legacySidebarMessages.sidebarTitleVisibleToStaffOnly.defaultMessage),
    ).toBeInTheDocument();
    expect(
      await within(await screen.findByTestId('course-unit-sidebar'))
        .findByText(unitInfoMessages.visibilityStaffOnlyTitle.defaultMessage),
    ).toBeInTheDocument();
  });

  it('shows the Tags sidebar when enabled', async () => {
    mergeAppConfig(appId, {
      ENABLE_TAGGING_TAXONOMY_PAGES: 'true',
    });
    render(<RootWrapper />);
    await waitFor(() => {
      expect(screen.getByText('Unit tags')).toBeInTheDocument();
    });
  });

  it('hides the Tags sidebar when not enabled', async () => {
    mergeAppConfig(appId, {
      ENABLE_TAGGING_TAXONOMY_PAGES: 'false',
    });
    render(<RootWrapper />);
    await waitFor(() => {
      expect(screen.queryByText('Unit tags')).not.toBeInTheDocument();
    });
  });

  describe('Copy paste functionality', () => {
    beforeEach(() => {
      mergeAppConfig(appId, {
        ENABLE_UNIT_PAGE_NEW_DESIGN: false,
      });
    });

    it('should copy a unit, paste it as a new unit, and update the course section vertical data', async () => {
      const user = userEvent.setup();
      render(<RootWrapper />);

      axiosMock
        .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
        .reply(200, {
          ...courseSectionVerticalMock,
          xblock_info: {
            ...courseSectionVerticalMock.xblock_info,
            enable_copy_paste_units: true,
          },
        });

      await loadCourseSectionVertical(queryClient, mockBlockId);

      await user.click(
        await screen.findByRole('button', { name: legacySidebarMessages.actionButtonCopyUnitTitle.defaultMessage }),
      );
      await user.click(screen.getByRole('button', { name: courseSequenceMessages.pasteAsNewUnitLink.defaultMessage }));

      let units: HTMLElement[] | null = null;
      const updatedCourseSectionVerticalData = cloneDeep(courseSectionVerticalMock);
      const updatedAncestorsChild = updatedCourseSectionVerticalData.xblock_info.ancestor_info.ancestors[0];
      set(updatedCourseSectionVerticalData, 'xblock_info.ancestor_info.ancestors[0].child_info.children', [
        ...updatedAncestorsChild.child_info!.children,
        courseUnitMock,
      ]);

      await waitFor(() => {
        units = screen.getAllByTestId('course-unit-btn');
        const courseUnits = courseSectionVerticalMock.xblock_info.ancestor_info.ancestors[0].child_info!.children;
        expect(units).toHaveLength(courseUnits.length);
      });

      axiosMock
        .onPost(postXBlockBaseApiUrl(), postXBlockBody)
        .reply(200, { dummy: 'value' });
      axiosMock
        .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
        .reply(200, {
          ...updatedCourseSectionVerticalData,
        });

      await loadCourseSectionVertical(queryClient, mockBlockId);

      units = screen.getAllByTestId('course-unit-btn');
      const updatedCourseUnits = updatedCourseSectionVerticalData
        .xblock_info.ancestor_info.ancestors[0].child_info!.children;

      expect(units.length).toEqual(updatedCourseUnits.length);
      expect(mockedUsedNavigate).toHaveBeenCalled();
      expect(mockedUsedNavigate)
        .toHaveBeenCalledWith(`/course/${courseId}/container/${mockBlockId}/${updatedAncestorsChild.id}`, {
          replace: true,
          preventScrollReset: true,
        });
    });

    it('should increase the number of course XBlocks after copying and pasting a block', async () => {
      const user = userEvent.setup();
      render(<RootWrapper />);

      simulatePostMessageEvent(messageTypes.copyXBlock, {
        id: courseVerticalChildrenMock.children[0].block_id,
      });

      axiosMock
        .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
        .reply(200, {
          ...courseSectionVerticalMock,
          xblock_info: {
            ...courseSectionVerticalMock.xblock_info,
            enable_copy_paste_units: true,
          },
        });
      await loadCourseSectionVertical(queryClient, mockBlockId);

      await user.click(
        await screen.findByRole('button', { name: legacySidebarMessages.actionButtonCopyUnitTitle.defaultMessage }),
      );

      await waitFor(() => {
        const iframe = screen.getByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
        expect(iframe).toHaveAttribute(
          'aria-label',
          xblockContainerIframeMessages.xblockIframeLabel.defaultMessage
            .replace('{xblockCount}', courseVerticalChildrenMock.children.length.toString()),
        );

        simulatePostMessageEvent(messageTypes.copyXBlock, {
          id: courseVerticalChildrenMock.children[0].block_id,
        });
      });

      const updatedCourseVerticalChildren = [
        ...courseVerticalChildrenMock.children,
        {
          name: 'Copy XBlock',
          block_id: '1234567890',
          block_type: 'drag-and-drop-v2',
          user_partition_info: {
            selectable_partitions: [],
            selected_partition_index: -1,
            selected_groups_label: '',
          },
        },
      ];

      axiosMock
        .onGet(getCourseVerticalChildrenApiUrl(mockBlockId))
        .reply(200, {
          ...courseVerticalChildrenMock,
          children: updatedCourseVerticalChildren,
        });

      await loadCourseVerticalChildren(queryClient, mockBlockId);

      await waitFor(() => {
        const iframe = screen.getByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
        expect(iframe).toHaveAttribute(
          'aria-label',
          xblockContainerIframeMessages.xblockIframeLabel.defaultMessage
            .replace('{xblockCount}', updatedCourseVerticalChildren.length.toString()),
        );
      });
    });

    it('displays a notification about new files after pasting a component', async () => {
      const user = userEvent.setup();
      render(<RootWrapper />);

      axiosMock
        .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
        .reply(200, {
          ...courseSectionVerticalMock,
          xblock_info: {
            ...courseSectionVerticalMock.xblock_info,
            enable_copy_paste_units: true,
          },
        });

      await loadCourseSectionVertical(queryClient, mockBlockId);

      await user.click(
        await screen.findByRole('button', { name: legacySidebarMessages.actionButtonCopyUnitTitle.defaultMessage }),
      );
      axiosMock
        .onPost(postXBlockBaseApiUrl())
        .reply(200, clipboardMockResponse);
      await user.click(screen.getByRole('button', { name: courseSequenceMessages.pasteAsNewUnitLink.defaultMessage }));

      const newFilesAlert = await screen.findByTestId('has-new-files-alert');
      // The notices are kept for the page of the new unit
      expect(JSON.parse(global.localStorage.getItem('staticFileNotices')!)).toEqual(
        clipboardMockResponse.staticFileNotices,
      );

      expect(
        within(newFilesAlert)
          .getByText(pasteNotificationsMessages.hasNewFilesTitle.defaultMessage),
      ).toBeInTheDocument();
      expect(
        within(newFilesAlert)
          .getByText(pasteNotificationsMessages.hasNewFilesDescription.defaultMessage),
      ).toBeInTheDocument();
      expect(
        within(newFilesAlert)
          .getByText(pasteNotificationsMessages.hasNewFilesButtonText.defaultMessage),
      ).toBeInTheDocument();
      // The course's Files page, in Authoring
      expect(
        within(newFilesAlert).getByRole('link', {
          name: pasteNotificationsMessages.hasNewFilesButtonText.defaultMessage,
        }),
      ).toHaveAttribute('href', `/course/${courseId}/assets`);
      clipboardMockResponse.staticFileNotices.newFiles.forEach((fileName) => {
        expect(within(newFilesAlert).getByText(fileName)).toBeInTheDocument();
      });

      await user.click(within(newFilesAlert).getByText(/Dismiss/i));

      expect(screen.queryByTestId('has-new-files-alert')).toBeNull();
    });

    it('displays a notification about conflicting errors after pasting a component', async () => {
      const user = userEvent.setup();
      render(<RootWrapper />);

      axiosMock
        .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
        .reply(200, {
          ...courseSectionVerticalMock,
          xblock_info: {
            ...courseSectionVerticalMock.xblock_info,
            enable_copy_paste_units: true,
          },
        });

      await loadCourseSectionVertical(queryClient, mockBlockId);

      await user.click(
        await screen.findByRole('button', { name: legacySidebarMessages.actionButtonCopyUnitTitle.defaultMessage }),
      );
      axiosMock
        .onPost(postXBlockBaseApiUrl())
        .reply(200, clipboardMockResponse);
      await user.click(screen.getByRole('button', { name: courseSequenceMessages.pasteAsNewUnitLink.defaultMessage }));

      const conflictingErrorsAlert = await screen.findByTestId('has-conflicting-errors-alert');

      expect(
        within(conflictingErrorsAlert)
          .getByText(pasteNotificationsMessages.hasConflictingErrorsTitle.defaultMessage),
      ).toBeInTheDocument();
      expect(
        within(conflictingErrorsAlert)
          .getByText(pasteNotificationsMessages.hasConflictingErrorsDescription.defaultMessage),
      ).toBeInTheDocument();
      expect(
        within(conflictingErrorsAlert)
          .getByText(pasteNotificationsMessages.hasConflictingErrorsButtonText.defaultMessage),
      ).toBeInTheDocument();
      expect(
        within(conflictingErrorsAlert).getByRole('link', {
          name: pasteNotificationsMessages.hasConflictingErrorsButtonText.defaultMessage,
        }),
      ).toHaveAttribute('href', `/course/${courseId}/assets`);
      clipboardMockResponse.staticFileNotices.conflictingFiles.forEach((fileName) => {
        expect(within(conflictingErrorsAlert).getByText(fileName)).toBeInTheDocument();
      });

      await user.click(within(conflictingErrorsAlert).getByText(/Dismiss/i));

      expect(screen.queryByTestId('has-conflicting-errors-alert')).toBeNull();
    });

    it('displays a notification about error files after pasting a component', async () => {
      const user = userEvent.setup();
      render(<RootWrapper />);

      axiosMock
        .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
        .reply(200, {
          ...courseSectionVerticalMock,
          xblock_info: {
            ...courseSectionVerticalMock.xblock_info,
            enable_copy_paste_units: true,
          },
        });

      await loadCourseSectionVertical(queryClient, mockBlockId);

      await user.click(
        await screen.findByRole('button', { name: legacySidebarMessages.actionButtonCopyUnitTitle.defaultMessage }),
      );
      axiosMock
        .onPost(postXBlockBaseApiUrl())
        .reply(200, clipboardMockResponse);
      await user.click(screen.getByRole('button', { name: courseSequenceMessages.pasteAsNewUnitLink.defaultMessage }));

      const errorFilesAlert = await screen.findByTestId('has-error-files-alert');

      expect(
        within(errorFilesAlert)
          .getByText(pasteNotificationsMessages.hasErrorsTitle.defaultMessage),
      ).toBeInTheDocument();
      expect(
        within(errorFilesAlert)
          .getByText(pasteNotificationsMessages.hasErrorsDescription.defaultMessage),
      ).toBeInTheDocument();

      await user.click(within(errorFilesAlert).getByText(/Dismiss/i));

      expect(screen.queryByTestId('has-error-files')).toBeNull();
    });

    it('should hide the "Paste component" block if canPasteComponent is false', async () => {
      render(<RootWrapper />);

      axiosMock
        .onGet(getCourseVerticalChildrenApiUrl(mockBlockId))
        .reply(200, {
          ...courseVerticalChildrenMock,
          canPasteComponent: false,
        });

      await loadCourseVerticalChildren(queryClient, mockBlockId);

      expect(screen.queryByRole('button', {
        name: messages.pasteButtonText.defaultMessage,
      })).not.toBeInTheDocument();
      expect(screen.queryByText(
        pasteComponentMessages.pasteButtonWhatsInClipboardText.defaultMessage,
      )).not.toBeInTheDocument();
    });
  });

  describe('Move functionality', () => {
    const requestData = {
      sourceLocator: 'block-v1:edX+DemoX+Demo_Course+type@vertical+block@867dddb6f55d410caaa9c1eb9c6743ec',
      targetParentLocator: 'block-v1:edX+DemoX+Demo_Course+type@course+block@course',
      title: 'Getting Started',
      currentParentLocator: 'block-v1:edX+DemoX+Demo_Course+type@sequential+block@19a30717eff543078a5d94ae9d6c18a5',
      isMoving: true,
      callbackFn: jest.fn(),
    };
    const messageEvent = new MessageEvent('message', {
      data: {
        type: messageTypes.showMoveXBlockModal,
        payload: {
          sourceXBlockInfo: {
            id: requestData.sourceLocator,
            displayName: requestData.title,
          },
          sourceParentXBlockInfo: {
            id: requestData.currentParentLocator,
            category: 'vertical',
            hasChildren: true,
          },
        },
      },
      origin: getCmsOrigin(),
    });

    /** Move the first component to another unit, using the "Move" modal. */
    const moveXBlock = async (user: ReturnType<typeof userEvent.setup>) => {
      axiosMock
        .onPatch(postXBlockBaseApiUrl())
        .reply(200, {});
      axiosMock
        .onGet(getCourseOutlineInfoUrl(courseId))
        .reply(200, courseOutlineInfoMock);

      await screen.findByText(unitDisplayName);
      window.dispatchEvent(messageEvent);
      await screen.findByText(
        moveModalMessages.moveModalTitle.defaultMessage.replace('{displayName}', requestData.title),
      );

      const currentSection = courseOutlineInfoMock.child_info.children[1];
      await user.click(
        await screen.findByRole('button', {
          name:
            `${currentSection.display_name} ${moveModalMessages.moveModalOutlineItemCurrentLocationText.defaultMessage} ${moveModalMessages.moveModalOutlineItemViewText.defaultMessage}`,
        }),
      );
      const currentSubsection = currentSection.child_info.children[1];
      await user.click(
        await screen.findByRole('button', {
          name: `${currentSubsection.display_name} ${moveModalMessages.moveModalOutlineItemViewText.defaultMessage}`,
        }),
      );
      const targetUnit = currentSubsection.child_info!.children[0];
      await user.click(
        await screen.findByRole('button', {
          name: `${targetUnit.display_name} ${moveModalMessages.moveModalOutlineItemViewText.defaultMessage}`,
        }),
      );
      await user.click(screen.getByRole('button', {
        name: moveModalMessages.moveModalSubmitButton.defaultMessage,
      }));
      await screen.findByText(messages.alertMoveSuccessTitle.defaultMessage);
      return targetUnit;
    };

    it('should display "Move Modal" on receive trigger message', async () => {
      render(<RootWrapper />);

      await screen.findByText(unitDisplayName);

      axiosMock
        .onGet(getCourseOutlineInfoUrl(courseId))
        .reply(200, courseOutlineInfoMock);
      await loadCourseOutlineInfo(queryClient, courseId);

      window.dispatchEvent(messageEvent);

      await screen.findByText(
        moveModalMessages.moveModalTitle.defaultMessage.replace('{displayName}', requestData.title),
      );
      expect(screen.getByRole('button', { name: moveModalMessages.moveModalSubmitButton.defaultMessage }))
        .toBeInTheDocument();
      expect(screen.getByRole('button', { name: moveModalMessages.moveModalCancelButton.defaultMessage }))
        .toBeInTheDocument();
    });

    it('should navigates to xBlock current unit', async () => {
      const user = userEvent.setup();
      render(<RootWrapper />);

      await screen.findByText(unitDisplayName);

      axiosMock
        .onGet(getCourseOutlineInfoUrl(courseId))
        .reply(200, courseOutlineInfoMock);
      await loadCourseOutlineInfo(queryClient, courseId);

      window.dispatchEvent(messageEvent);

      await screen.findByText(
        moveModalMessages.moveModalTitle.defaultMessage.replace('{displayName}', requestData.title),
      );

      const currentSection = courseOutlineInfoMock.child_info.children[1];
      const currentSectionItemBtn = screen.getByRole('button', {
        name:
          `${currentSection.display_name} ${moveModalMessages.moveModalOutlineItemCurrentLocationText.defaultMessage} ${moveModalMessages.moveModalOutlineItemViewText.defaultMessage}`,
      });
      expect(currentSectionItemBtn).toBeInTheDocument();
      await user.click(currentSectionItemBtn);

      await waitFor(async () => {
        const currentSubsection = currentSection.child_info.children[0];
        const currentSubsectionItemBtn = screen.getByRole('button', {
          name:
            `${currentSubsection.display_name} ${moveModalMessages.moveModalOutlineItemCurrentLocationText.defaultMessage} ${moveModalMessages.moveModalOutlineItemViewText.defaultMessage}`,
        });
        expect(currentSubsectionItemBtn).toBeInTheDocument();
        await user.click(currentSubsectionItemBtn);
      });

      await waitFor(() => {
        const currentComponentLocationText = screen.getByText(
          moveModalMessages.moveModalOutlineItemCurrentComponentLocationText.defaultMessage,
        );
        expect(currentComponentLocationText).toBeInTheDocument();
      });
    });

    it('should allow move operation and handles it successfully', async () => {
      const user = userEvent.setup();
      render(<RootWrapper />);

      axiosMock
        .onPatch(postXBlockBaseApiUrl())
        .reply(200, {});

      axiosMock
        .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
        .reply(200, courseSectionVerticalMock);

      await screen.findByText(unitDisplayName);

      axiosMock
        .onGet(getCourseOutlineInfoUrl(courseId))
        .reply(200, courseOutlineInfoMock);
      await loadCourseOutlineInfo(queryClient, courseId);

      window.dispatchEvent(messageEvent);

      await screen.findByText(
        moveModalMessages.moveModalTitle.defaultMessage.replace('{displayName}', requestData.title),
      );

      const currentSection = courseOutlineInfoMock.child_info.children[1];
      const currentSectionItemBtn = screen.getByRole('button', {
        name:
          `${currentSection.display_name} ${moveModalMessages.moveModalOutlineItemCurrentLocationText.defaultMessage} ${moveModalMessages.moveModalOutlineItemViewText.defaultMessage}`,
      });
      expect(currentSectionItemBtn).toBeInTheDocument();
      await user.click(currentSectionItemBtn);

      const currentSubsection = currentSection.child_info.children[1];
      await waitFor(async () => {
        const currentSubsectionItemBtn = screen.getByRole('button', {
          name: `${currentSubsection.display_name} ${moveModalMessages.moveModalOutlineItemViewText.defaultMessage}`,
        });
        expect(currentSubsectionItemBtn).toBeInTheDocument();
        await user.click(currentSubsectionItemBtn);
      });

      await waitFor(async () => {
        const currentUnit = currentSubsection.child_info!.children[0];
        const currentUnitItemBtn = screen.getByRole('button', {
          name: `${currentUnit.display_name} ${moveModalMessages.moveModalOutlineItemViewText.defaultMessage}`,
        });
        expect(currentUnitItemBtn).toBeInTheDocument();
        await user.click(currentUnitItemBtn);
      });

      const moveModalBtn = screen.getByRole('button', {
        name: moveModalMessages.moveModalSubmitButton.defaultMessage,
      });
      expect(moveModalBtn).toBeInTheDocument();
      expect(moveModalBtn).not.toBeDisabled();
      await user.click(moveModalBtn);

      await waitFor(() => {
        expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
        expect(window.scrollTo).toHaveBeenCalledTimes(1);
      });
    });

    it('closes the modal and tells the iframe as soon as the component is moved', async () => {
      const user = userEvent.setup();
      render(<RootWrapper />);
      const iframe = await screen.findByTitle(
        xblockContainerIframeMessages.xblockIframeTitle.defaultMessage,
      ) as HTMLIFrameElement;
      const postMessage = jest.spyOn(iframe.contentWindow!, 'postMessage');
      // The unit is never refetched
      axiosMock.onGet(getCourseSectionVerticalApiUrl(mockBlockId)).reply(() => new Promise(() => {}));
      axiosMock.onGet(getCourseVerticalChildrenApiUrl(mockBlockId)).reply(() => new Promise(() => {}));

      await moveXBlock(user);

      expect(postMessage).toHaveBeenCalledWith({
        type: messageTypes.completeXBlockMoving,
        payload: { locator: requestData.sourceLocator },
      }, getCmsOrigin());
      expect(screen.queryByText(
        moveModalMessages.moveModalTitle.defaultMessage.replace('{displayName}', requestData.title),
      )).not.toBeInTheDocument();
      // The outline was loaded once, when the modal was opened, and not again after the move
      const outlineRequests = () =>
        axiosMock.history.get.filter((request) => request.url === getCourseOutlineInfoUrl(courseId));
      expect(outlineRequests()).toHaveLength(1);

      // It's loaded again when the modal is opened again
      queryClient.setDefaultOptions({ queries: { retry: false, staleTime: 60 * 60_000 } });
      window.dispatchEvent(messageEvent);
      await waitFor(() => expect(outlineRequests()).toHaveLength(2));
    });

    it('should display "Move Confirmation" alert after moving and undo operations', async () => {
      const user = userEvent.setup();
      render(<RootWrapper />);

      await moveXBlock(user);

      simulatePostMessageEvent(messageTypes.rollbackMovedXBlock, { locator: requestData.sourceLocator });

      const dismissButton = screen.getByRole('button', {
        name: /dismiss/i,
        hidden: true,
      });
      const undoButton = screen.getByRole('button', {
        name: messages.undoMoveButton.defaultMessage,
        hidden: true,
      });
      const newLocationButton = screen.getByRole('button', {
        name: messages.newLocationButton.defaultMessage,
        hidden: true,
      });

      expect(screen.getByText(messages.alertMoveSuccessTitle.defaultMessage)).toBeInTheDocument();
      expect(screen.getByText(`${requestData.title} has been moved`)).toBeInTheDocument();
      expect(dismissButton).toBeInTheDocument();
      expect(undoButton).toBeInTheDocument();
      expect(newLocationButton).toBeInTheDocument();

      await user.click(undoButton);

      await waitFor(() => {
        expect(screen.getByText(messages.alertMoveCancelTitle.defaultMessage)).toBeInTheDocument();
      });
      // The undo moves the component back to this unit
      expect(axiosMock.history.patch).toHaveLength(2);
      expect(JSON.parse(axiosMock.history.patch[1].data)).toEqual({
        parent_locator: mockBlockId,
        move_source_locator: requestData.sourceLocator,
      });
      expect(screen.getByText(
        messages.alertMoveCancelDescription.defaultMessage.replace('{title}', requestData.title),
      )).toBeInTheDocument();
      expect(dismissButton).toBeInTheDocument();
      expect(undoButton).not.toBeInTheDocument();
      expect(newLocationButton).not.toBeInTheDocument();
    });

    it('should navigate to new location by button click', async () => {
      const user = userEvent.setup();
      render(<RootWrapper />);

      const targetUnit = await moveXBlock(user);

      const newLocationButton = screen.getByRole('button', {
        name: messages.newLocationButton.defaultMessage,
        hidden: true,
      });
      await user.click(newLocationButton);
      expect(mockedUsedNavigate).toHaveBeenCalledWith(`/course/${courseId}/container/${targetUnit.id}`);
    });

    it('should hide the "Move Confirmation" alert when dismissed', async () => {
      const user = userEvent.setup();
      render(<RootWrapper />);

      await moveXBlock(user);
      await user.click(screen.getByRole('button', { name: /dismiss/i, hidden: true }));

      await waitFor(() => {
        expect(screen.queryByText(messages.alertMoveSuccessTitle.defaultMessage)).not.toBeInTheDocument();
      });
    });
  });

  describe('XBlock restrict access', () => {
    it('opens xblock restrict access modal successfully', async () => {
      render(<RootWrapper />);

      const modalSubtitleText = configureModalMessages.restrictAccessTo.defaultMessage;
      const modalCancelBtnText = configureModalMessages.cancelButton.defaultMessage;
      const modalSaveBtnText = configureModalMessages.saveButton.defaultMessage;

      await waitFor(() => {
        const iframe = screen.getByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
        const usageId = courseVerticalChildrenMock.children[0].block_id;
        expect(iframe).toBeInTheDocument();

        simulatePostMessageEvent(messageTypes.manageXBlockAccess, {
          usageId,
        });
      });

      await waitFor(() => {
        const configureModal = screen.getByTestId('configure-modal');

        expect(within(configureModal).getByText(modalSubtitleText)).toBeInTheDocument();
        expect(within(configureModal).getByRole('button', { name: modalCancelBtnText })).toBeInTheDocument();
        expect(within(configureModal).getByRole('button', { name: modalSaveBtnText })).toBeInTheDocument();
      });
    });

    it('closes xblock restrict access modal when cancel button is clicked', async () => {
      const user = userEvent.setup();
      render(<RootWrapper />);

      await waitFor(() => {
        const iframe = screen.getByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
        expect(iframe).toBeInTheDocument();
        simulatePostMessageEvent(messageTypes.manageXBlockAccess, {
          usageId: courseVerticalChildrenMock.children[0].block_id,
        });
      });

      await waitFor(async () => {
        const configureModal = screen.getByTestId('configure-modal');
        expect(configureModal).toBeInTheDocument();
        await user.click(
          within(configureModal).getByRole('button', {
            name: configureModalMessages.cancelButton.defaultMessage,
          }),
        );
        expect(handleConfigureSubmitMock).not.toHaveBeenCalled();
      });

      expect(screen.queryByTestId('configure-modal')).not.toBeInTheDocument();
    });

    it('handles submit xblock restrict access data when save button is clicked', async () => {
      const user = userEvent.setup();
      axiosMock
        .onPost(getXBlockBaseApiUrl(id), {
          publish: PUBLISH_TYPES.republish,
          metadata: { visible_to_staff_only: false, group_access: { 970807507: [1959537066] } },
        })
        .reply(200, { dummy: 'value' });

      render(<RootWrapper />);

      const accessGroupName1 = userPartitionInfoFormatted.selectablePartitions[0].groups[0].name;
      const accessGroupName2 = userPartitionInfoFormatted.selectablePartitions[0].groups[1].name;

      await waitFor(() => {
        const iframe = screen.getByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
        expect(iframe).toBeInTheDocument();
      });

      await act(async () => {
        simulatePostMessageEvent(messageTypes.manageXBlockAccess, {
          usageId: courseVerticalChildrenMock.children[0].block_id,
        });
      });

      const configureModal = await waitFor(() => screen.getByTestId('configure-modal'));
      expect(configureModal).toBeInTheDocument();

      expect(within(configureModal).queryByText(accessGroupName1)).not.toBeInTheDocument();
      expect(within(configureModal).queryByText(accessGroupName2)).not.toBeInTheDocument();

      const restrictAccessSelect = screen.getByRole('combobox', {
        name: configureModalMessages.restrictAccessTo.defaultMessage,
      });

      await user.selectOptions(restrictAccessSelect, '0');

      await waitFor(() => {
        userPartitionInfoFormatted.selectablePartitions[0].groups.forEach((group) => {
          const checkbox = within(configureModal).getByRole('checkbox', { name: group.name });
          expect(checkbox).not.toBeChecked();
          expect(checkbox).toBeInTheDocument();
        });
      });

      const group1Checkbox = within(configureModal).getByRole('checkbox', { name: accessGroupName1 });
      await user.click(group1Checkbox);
      expect(group1Checkbox).toBeChecked();

      const saveModalBtnText = within(configureModal).getByRole('button', {
        name: configureModalMessages.saveButton.defaultMessage,
      });

      expect(saveModalBtnText).toBeInTheDocument();
      await user.click(saveModalBtnText);

      await waitFor(() => {
        expect(axiosMock.history.post.length).toBeGreaterThan(0);
        expect(axiosMock.history.post[0].url).toBe(getXBlockBaseApiUrl(id));
      });

      expect(screen.queryByTestId('configure-modal')).not.toBeInTheDocument();
    });
  });

  const checkLegacyEditModalOnEditMessage = async () => {
    const user = userEvent.setup();
    render(<RootWrapper />);

    await waitFor(async () => {
      const editButton = screen.getByTestId('header-edit-button');
      expect(editButton).toBeInTheDocument();
      const xblocksIframe = screen.getByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
      expect(xblocksIframe).toBeInTheDocument();
      await user.click(editButton);
    });
  };

  const checkRenderVisibilityModal = async (headingMessageId) => {
    const user = userEvent.setup();
    const { findByRole, getByTestId } = render(<RootWrapper />);
    let configureModal;
    let restrictAccessSelect;

    const headerConfigureBtn = await findByRole('button', { name: /settings/i });
    await user.click(headerConfigureBtn);

    await waitFor(() => {
      configureModal = getByTestId('configure-modal');
      restrictAccessSelect = within(configureModal)
        .getByRole('combobox', { name: configureModalMessages.restrictAccessTo.defaultMessage });
      expect(
        within(configureModal)
          .getByRole('heading', { name: configureModalMessages[headingMessageId].defaultMessage }),
      ).toBeInTheDocument();
      expect(
        within(configureModal)
          .queryByText(configureModalMessages.unitVisibility.defaultMessage),
      ).not.toBeInTheDocument();
      expect(
        within(configureModal)
          .getByText(configureModalMessages.restrictAccessTo.defaultMessage),
      ).toBeInTheDocument();
      expect(restrictAccessSelect).toBeInTheDocument();
      expect(restrictAccessSelect).toHaveValue('-1');
    });

    const modalSaveBtn = within(configureModal)
      .getByRole('button', { name: configureModalMessages.saveButton.defaultMessage });
    await user.click(modalSaveBtn);
  };

  describe('Library Content page', () => {
    const newUnitId = '12345';

    beforeEach(async () => {
      axiosMock
        .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
        .reply(200, {
          ...courseSectionVerticalMock,
          xblock: {
            ...courseSectionVerticalMock.xblock,
            category: 'library_content',
          },
          xblock_info: {
            ...courseSectionVerticalMock.xblock_info,
            category: 'library_content',
          },
        });
      await loadCourseSectionVertical(queryClient, mockBlockId);
    });

    it('navigates to library content page on receive window event', async () => {
      render(<RootWrapper />);

      await waitFor(() => {
        simulatePostMessageEvent(messageTypes.handleViewXBlockContent, { usageId: newUnitId });
        expect(mockedUsedNavigate).toHaveBeenCalledWith(`/course/${courseId}/container/${newUnitId}/${sequenceId}`);
      });
    });

    it('should render library content page correctly', async () => {
      const {
        findByText,
        getByRole,
        queryByRole,
        findByTestId,
      } = render(<RootWrapper />);

      const currentSectionName = courseSectionVerticalMock.xblock_info.ancestor_info.ancestors[1].display_name;
      const currentSubSectionName = courseSectionVerticalMock.xblock_info.ancestor_info.ancestors[1].display_name;

      const unitHeaderTitle = await findByTestId('unit-header-title');
      await findByText(unitDisplayName);
      await waitFor(() => {
        expect(within(unitHeaderTitle).getByRole('button', { name: headerTitleMessages.altButtonEdit.defaultMessage }))
          .toBeInTheDocument();
        expect(
          within(unitHeaderTitle).getByRole('button', { name: headerTitleMessages.altButtonSettings.defaultMessage }),
        ).toBeInTheDocument();
        expect(getByRole('button', { name: currentSectionName })).toBeInTheDocument();
        expect(getByRole('button', { name: currentSubSectionName })).toBeInTheDocument();

        expect(queryByRole('heading', { name: addComponentMessages.title.defaultMessage })).not.toBeInTheDocument();
        expect(queryByRole('button', { name: headerNavigationsMessages.viewLiveButton.defaultMessage })).not
          .toBeInTheDocument();
        expect(queryByRole('button', { name: headerNavigationsMessages.previewButton.defaultMessage })).not
          .toBeInTheDocument();

        expect(queryByRole('heading', { name: /unit tags/i })).not.toBeInTheDocument();
        expect(queryByRole('heading', { name: /unit location/i })).not.toBeInTheDocument();
      });
    });

    it('should display visibility modal correctly', async () => {
      mergeAppConfig(appId, {
        ENABLE_UNIT_PAGE_NEW_DESIGN: false,
      });
      await checkRenderVisibilityModal('libraryContentAccess');
    });

    it('opens legacy edit modal on edit button click', async () => {
      mergeAppConfig(appId, {
        ENABLE_UNIT_PAGE_NEW_DESIGN: false,
      });
      await checkLegacyEditModalOnEditMessage();
    });
  });

  describe('Split Test Content page', () => {
    const newUnitId = '12345';

    beforeEach(async () => {
      mergeAppConfig(appId, {
        ENABLE_UNIT_PAGE_NEW_DESIGN: false,
      });
      axiosMock
        .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
        .reply(200, {
          ...courseSectionVerticalMock,
          xblock: {
            ...courseSectionVerticalMock.xblock,
            category: 'split_test',
          },
          xblock_info: {
            ...courseSectionVerticalMock.xblock_info,
            category: 'split_test',
          },
        });
      await loadCourseSectionVertical(queryClient, mockBlockId);
    });

    it('navigates to split test content page on receive window event', async () => {
      render(<RootWrapper />);

      simulatePostMessageEvent(messageTypes.handleViewXBlockContent, { usageId: newUnitId });
      expect(mockedUsedNavigate).toHaveBeenCalledWith(`/course/${courseId}/container/${newUnitId}/${sequenceId}`);
    });

    it('navigates to group configuration page on receive window event', async () => {
      const groupId = 12345;
      render(<RootWrapper />);

      simulatePostMessageEvent(messageTypes.handleViewGroupConfigurations, { usageId: `${courseId}#${groupId}` });
      expect(mockedUsedNavigate).toHaveBeenCalledWith(`/course/${courseId}/group_configurations#${groupId}`);
    });

    it('displays processing notification on receiving post message', async () => {
      render(<RootWrapper />);

      await waitFor(() => {
        simulatePostMessageEvent(messageTypes.addNewComponent);
        expect(mockShowToast).toHaveBeenCalledWith(NOTIFICATION_MESSAGES.adding);
      });

      await waitFor(() => {
        simulatePostMessageEvent(messageTypes.hideProcessingNotification);
        expect(mockCloseToast).toHaveBeenCalled();
      });

      await waitFor(() => {
        simulatePostMessageEvent(messageTypes.pasteNewComponent);
        expect(mockShowToast).toHaveBeenCalledWith(NOTIFICATION_MESSAGES.pasting);
      });

      await waitFor(() => {
        simulatePostMessageEvent(messageTypes.hideProcessingNotification);
        expect(mockCloseToast).toHaveBeenCalledTimes(2);
      });
    });

    it('should render split test content page correctly', async () => {
      render(<RootWrapper />);

      const currentSectionName = courseSectionVerticalMock.xblock_info.ancestor_info.ancestors[1].display_name;
      const currentSubSectionName = courseSectionVerticalMock.xblock_info.ancestor_info.ancestors[1].display_name;
      const helpLinkUrl =
        'https://docs.openedx.org/en/latest/educators/references/course_development/parent_child_components.html';

      await waitFor(() => {
        const unitHeaderTitle = screen.getByTestId('unit-header-title');
        expect(screen.getByText(unitDisplayName)).toBeInTheDocument();
        expect(within(unitHeaderTitle).getByRole('button', { name: headerTitleMessages.altButtonEdit.defaultMessage }))
          .toBeInTheDocument();
        expect(
          within(unitHeaderTitle).getByRole('button', { name: headerTitleMessages.altButtonSettings.defaultMessage }),
        ).toBeInTheDocument();
        expect(screen.getByRole('button', { name: currentSectionName })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: currentSubSectionName })).toBeInTheDocument();

        expect(screen.queryByRole('heading', { name: addComponentMessages.title.defaultMessage })).not
          .toBeInTheDocument();
        expect(screen.queryByRole('button', { name: headerNavigationsMessages.viewLiveButton.defaultMessage })).not
          .toBeInTheDocument();
        expect(screen.queryByRole('button', { name: headerNavigationsMessages.previewButton.defaultMessage })).not
          .toBeInTheDocument();

        expect(screen.queryByRole('heading', { name: /unit tags/i })).not.toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: /unit location/i })).not.toBeInTheDocument();

        // Sidebar
        const sidebarContent = [
          {
            query: screen.queryByRole,
            type: 'heading',
            name: legacySidebarMessages.sidebarSplitTestAddComponentTitle.defaultMessage,
          },
          {
            query: screen.queryByText,
            name: legacySidebarMessages.sidebarSplitTestSelectComponentType.defaultMessage.replaceAll('{bold_tag}', ''),
          },
          { query: screen.queryByText, name: legacySidebarMessages.sidebarSplitTestComponentAdded.defaultMessage },
          {
            query: screen.queryByRole,
            type: 'heading',
            name: legacySidebarMessages.sidebarSplitTestEditComponentTitle.defaultMessage,
          },
          {
            query: screen.queryByText,
            name: legacySidebarMessages.sidebarSplitTestEditComponentInstruction.defaultMessage
              .replaceAll('{bold_tag}', ''),
          },
          {
            query: screen.queryByRole,
            type: 'heading',
            name: legacySidebarMessages.sidebarSplitTestReorganizeComponentTitle.defaultMessage,
          },
          {
            query: screen.queryByText,
            name: legacySidebarMessages.sidebarSplitTestReorganizeComponentInstruction.defaultMessage,
          },
          {
            query: screen.queryByText,
            name: legacySidebarMessages.sidebarSplitTestReorganizeGroupsInstruction.defaultMessage,
          },
          {
            query: screen.queryByRole,
            type: 'heading',
            name: legacySidebarMessages.sidebarSplitTestExperimentComponentTitle.defaultMessage,
          },
          {
            query: screen.queryByText,
            name: legacySidebarMessages.sidebarSplitTestExperimentComponentInstruction.defaultMessage,
          },
          {
            query: screen.queryByRole,
            type: 'link',
            name: legacySidebarMessages.sidebarSplitTestLearnMoreLinkLabel.defaultMessage,
          },
        ];

        sidebarContent.forEach(({ query, type, name }) => {
          // @ts-ignore
          expect(type ? query(type, { name }) : query(name)).toBeInTheDocument();
        });

        expect(
          screen.queryByRole('link', { name: legacySidebarMessages.sidebarSplitTestLearnMoreLinkLabel.defaultMessage }),
        ).toHaveAttribute('href', helpLinkUrl);
      });
    });

    it('should display visibility modal correctly', async () => (
      checkRenderVisibilityModal('splitTestAccess')
    ));

    it('opens legacy edit modal on edit button click', checkLegacyEditModalOnEditMessage);
  });

  describe('Generic Container XBlock page', () => {
    beforeEach(async () => {
      axiosMock
        .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
        .reply(200, {
          ...courseSectionVerticalMock,
          xblock: {
            ...courseSectionVerticalMock.xblock,
            category: 'custom_container',
          },
          xblock_info: {
            ...courseSectionVerticalMock.xblock_info,
            category: 'custom_container',
          },
        });
      await loadCourseSectionVertical(queryClient, mockBlockId);
    });

    it('renders the add-component strip for a generic container XBlock type', async () => {
      render(<RootWrapper />);

      expect(
        await screen.findByRole('heading', { name: addComponentMessages.title.defaultMessage }),
      ).toBeInTheDocument();
    });
  });

  describe('Add component authorization (authz)', () => {
    let waffleFlagsSpy;

    beforeEach(() => {
      // Enable authz so `canEditCourseContent` is driven by the mocked permissions API
      // rather than falling back to `true`.
      waffleFlagsSpy = mockWaffleFlags({ enableAuthzCourseAuthoring: true });
    });

    afterEach(() => {
      // Restore the real `useWaffleFlags` so the spy doesn't leak into later tests
      // (jest is not configured to restore mocks automatically).
      waffleFlagsSpy?.mockRestore();
    });

    it('renders the add-component strip when authz grants edit permission', async () => {
      validateUserPermissionsMock.mockResolvedValue({
        canViewCourse: true,
        canEditCourseContent: true,
        canPublishCourseContent: true,
      });

      render(<RootWrapper />);

      expect(
        await screen.findByRole('heading', { name: addComponentMessages.title.defaultMessage }),
      ).toBeInTheDocument();
    });

    it('hides the add-component strip when authz denies edit permission', async () => {
      validateUserPermissionsMock.mockResolvedValue({
        canViewCourse: true,
        canEditCourseContent: false,
        canPublishCourseContent: false,
      });

      render(<RootWrapper />);

      // Wait for the unit to finish rendering (the xblock iframe is always present)...
      await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
      // ...then confirm the add-component strip is gated out by the missing permission.
      expect(
        screen.queryByRole('heading', { name: addComponentMessages.title.defaultMessage }),
      ).not.toBeInTheDocument();
    });

    it('renders the paste-component button when authz grants edit permission', async () => {
      validateUserPermissionsMock.mockResolvedValue({
        canViewCourse: true,
        canEditCourseContent: true,
        canPublishCourseContent: true,
      });
      // Put a component (a non-structural block) on the clipboard so the paste button can appear.
      axiosMock = new MockAdapter(getAuthenticatedHttpClient());
      axiosMock.onGet(getClipboardUrl()).reply(200, clipboardXBlock);
      axiosMock.onGet(getCourseSectionVerticalApiUrl(mockBlockId)).reply(200, courseSectionVerticalMock);
      axiosMock.onGet(getCourseVerticalChildrenApiUrl(mockBlockId)).reply(200, courseVerticalChildrenMock);

      render(<RootWrapper />);

      expect(
        await screen.findByRole('button', { name: messages.pasteButtonText.defaultMessage }),
      ).toBeInTheDocument();
    });

    it('hides the paste-component button when authz denies edit permission', async () => {
      validateUserPermissionsMock.mockResolvedValue({
        canViewCourse: true,
        canEditCourseContent: false,
        canPublishCourseContent: false,
      });
      // Same clipboard setup as the granted case, so only the missing permission can hide the button.
      axiosMock = new MockAdapter(getAuthenticatedHttpClient());
      axiosMock.onGet(getClipboardUrl()).reply(200, clipboardXBlock);
      axiosMock.onGet(getCourseSectionVerticalApiUrl(mockBlockId)).reply(200, courseSectionVerticalMock);
      axiosMock.onGet(getCourseVerticalChildrenApiUrl(mockBlockId)).reply(200, courseVerticalChildrenMock);

      render(<RootWrapper />);

      await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
      expect(
        screen.queryByRole('button', { name: messages.pasteButtonText.defaultMessage }),
      ).not.toBeInTheDocument();
    });
  });

  it('renders and navigates to the new HTML XBlock editor after xblock duplicating', async () => {
    const updatedCourseVerticalChildrenMock = JSON.parse(JSON.stringify(courseVerticalChildrenMock));
    // Convert the second child from drag and drop to HTML:
    const targetChild = updatedCourseVerticalChildrenMock.children[1];
    targetChild.block_type = 'html';
    targetChild.name = 'Test HTML Block';
    targetChild.block_id = 'block-v1:OpenedX+L153+3T2023+type@html+block@test123original';

    axiosMock
      .onPost(postXBlockBaseApiUrl(), {
        parent_locator: mockBlockId,
        duplicate_source_locator: targetChild.block_id,
      })
      .replyOnce(200, { locator: '1234567890' });

    axiosMock
      .onGet(getCourseVerticalChildrenApiUrl(mockBlockId))
      .reply(200, updatedCourseVerticalChildrenMock);

    render(<RootWrapper />);
    await loadCourseVerticalChildren(queryClient, mockBlockId);

    await waitFor(() => {
      const iframe = screen.getByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
      expect(iframe).toBeInTheDocument();
    });

    // After duplicating, the editor modal will open:
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    simulatePostMessageEvent(messageTypes.duplicateXBlock, { usageId: targetChild.block_id });
    simulatePostMessageEvent(messageTypes.newXBlockEditor, { blockType: 'html', usageId: targetChild.block_id });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeInTheDocument();
    });
  });

  it('renders units from libraries with some components read-only', async () => {
    mergeAppConfig(appId, {
      ENABLE_TAGGING_TAXONOMY_PAGES: 'true',
      ENABLE_UNIT_PAGE_NEW_DESIGN: false,
    });
    render(<RootWrapper />);

    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          upstreamInfo: {
            ...courseSectionVerticalMock.xblock_info,
            upstreamRef: 'lct:org:lib:unit:unit-1',
            upstreamLink: 'some-link',
          },
        },
      });
    await loadCourseSectionVertical(queryClient, mockBlockId);

    // The user can view the upstream library, so the alert links to the unit in the library's units tab. That is
    // the page `upstreamLink` points to, as a router path.
    const libraryLink = await screen.findByRole('link', {
      name: messages.alertLibraryUnitReadOnlyLinkText.defaultMessage,
    });
    expect(libraryLink).toHaveAttribute('href', '/library/lib:org:lib/units/lct:org:lib:unit:unit-1');

    // Edit button should be enabled even for library imported units
    const unitHeaderTitle = screen.getByTestId('unit-header-title');
    const editButton = await within(unitHeaderTitle).findByRole(
      'button',
      { name: 'Edit' },
    );
    expect(editButton).toBeInTheDocument();
    expect(editButton).toBeEnabled();

    // The "Publish" button should still be enabled
    const courseUnitSidebar = screen.getByTestId('course-unit-sidebar');
    const publishButton = within(courseUnitSidebar).getByRole(
      'button',
      { name: legacySidebarMessages.actionButtonPublishTitle.defaultMessage },
    );
    expect(publishButton).toBeInTheDocument();
    expect(publishButton).toBeEnabled();

    // Does not render the "Add Components" section
    expect(screen.queryByText(addComponentMessages.title.defaultMessage)).not.toBeInTheDocument();
  });

  it('does not link to the upstream library when the user cannot view it', async () => {
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: false,
    });
    validateUserPermissionsMock.mockResolvedValue({
      canViewCourse: true,
      canEditCourseContent: true,
      canPublishCourseContent: true,
      canViewLibrary: false,
    });
    render(<RootWrapper />);

    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          upstreamInfo: {
            ...courseSectionVerticalMock.xblock_info,
            upstreamRef: 'lct:org:lib:unit:unit-1',
            upstreamLink: 'some-link',
          },
        },
      });
    await loadCourseSectionVertical(queryClient, mockBlockId);

    await waitFor(() => {
      expect(validateUserPermissionsMock).toHaveBeenCalledWith({
        canViewLibrary: {
          action: 'content_libraries.view_library',
          scope: 'lib:org:lib',
        },
      });
    });

    // The alert text is still shown, but "library content" is not a link
    expect(screen.getByText(/Only certain edits are possible for library content/)).toBeInTheDocument();
    expect(screen.queryByRole('link', {
      name: messages.alertLibraryUnitReadOnlyLinkText.defaultMessage,
    })).not.toBeInTheDocument();
  });

  it('renders new unit info/settings sidebar', async () => {
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: 'true',
    });
    const user = userEvent.setup();
    render(<RootWrapper />);

    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
      });
    await loadCourseSectionVertical(queryClient, mockBlockId);

    expect(await screen.findByRole('tab', { name: /details/i })).toBeInTheDocument();
    const settingsTab = screen.getByRole('tab', { name: /settings/i });
    expect(settingsTab).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /unit content summary/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /taxonomy alignments/i })).toBeInTheDocument();

    await user.click(settingsTab);

    expect(screen.getByRole('heading', { name: /visibility/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /access restrictions/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /discussion/i })).toBeInTheDocument();
  });

  it('displays the live state in the status bar', async () => {
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: 'true',
    });
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          currently_visible_to_students: true,
        },
      });
    await loadCourseSectionVertical(queryClient, mockBlockId);
    render(<RootWrapper />);
    expect(await screen.findByText('Live')).toBeInTheDocument();
  });

  it('should change the visibility of the unit in the settings sidebar', async () => {
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: 'true',
    });
    const user = userEvent.setup();
    render(<RootWrapper />);

    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
      });
    await loadCourseSectionVertical(queryClient, mockBlockId);

    // Move to settings
    expect(await screen.findByRole('heading', { name: /draft \(unpublished changes\)/i })).toBeInTheDocument();
    const settingsTab = await screen.findByRole('tab', { name: /settings/i });
    expect(settingsTab).toBeInTheDocument();
    await user.click(settingsTab);

    axiosMock
      .onPost(getXBlockBaseApiUrl(mockBlockId), {
        publish: PUBLISH_TYPES.republish,
        metadata: { visible_to_staff_only: true, discussion_enabled: true },
      })
      .reply(200, { dummy: 'value' });

    axiosMock
      .onGet(getCourseVerticalChildrenApiUrl(mockBlockId))
      .reply(200, courseVerticalChildrenMock);
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          visibility_state: UNIT_VISIBILITY_STATES.staffOnly,
          has_explicit_staff_lock: true,
        },
      });

    // Change Visibility to Staff Only
    expect(await screen.findByRole('heading', { name: /visibility/i })).toBeInTheDocument();
    const staffOnlyButton = await screen.findByRole('button', { name: /staff only/i });
    expect(staffOnlyButton).toBeInTheDocument();
    await user.click(staffOnlyButton);

    // Move to Details
    const detailsTab = await screen.findByRole('tab', { name: /details/i });
    await user.click(detailsTab);
    expect(await screen.findByRole('heading', { name: /visible to staff only/i })).toBeInTheDocument();

    axiosMock
      .onPost(getXBlockBaseApiUrl(mockBlockId), {
        publish: PUBLISH_TYPES.republish,
        metadata: { visible_to_staff_only: null, discussion_enabled: true },
      })
      .reply(200, { dummy: 'value' });
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          visibility_state: 'needs_attention',
          has_explicit_staff_lock: false,
        },
      });

    // Move to settings and change visibility to all
    const editVisibilityButton = await screen.findByRole('button', { name: /edit visibility/i });
    await user.click(editVisibilityButton);
    const studentVisibleButton = await screen.findByRole('button', { name: /student visible/i });
    await user.click(studentVisibleButton);
  });

  it('displays the staff only state in the status bar', async () => {
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: 'true',
    });

    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          currently_visible_to_students: false,
          visibility_state: 'staff_only',
        },
      });
    await loadCourseSectionVertical(queryClient, mockBlockId);
    render(<RootWrapper />);
    // (1) Chip in the header.
    // (2) Status title in the unit sidebar.
    expect((await screen.findAllByText('Staff Only')).length).toBe(2);
  });

  it('should disable discussions in the settings sidebar', async () => {
    const user = userEvent.setup();
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: 'true',
    });
    render(<RootWrapper />);

    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
      });
    await loadCourseSectionVertical(queryClient, mockBlockId);

    // Move to settings
    expect(await screen.findByRole('heading', { name: /draft \(unpublished changes\)/i })).toBeInTheDocument();
    const settingsTab = screen.getByRole('tab', { name: /settings/i });
    expect(settingsTab).toBeInTheDocument();
    await user.click(settingsTab);

    axiosMock
      .onPost(getXBlockBaseApiUrl(mockBlockId), {
        publish: PUBLISH_TYPES.republish,
        metadata: {
          visible_to_staff_only: null,
          discussion_enabled: false,
        },
      })
      .reply(200, { dummy: 'value' });
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          discussion_enabled: false,
        },
      });

    // Disable discussions
    const discussionButton = screen.getByRole('checkbox', { name: /enable discussion/i });
    expect(discussionButton).toBeChecked();
    await user.click(discussionButton);

    expect(discussionButton).not.toBeChecked();
  });

  it('should update the group access in the unit sidebar', async () => {
    const user = userEvent.setup();

    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: 'true',
    });
    render(<RootWrapper />);

    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
      });
    axiosMock
      .onPost(getXBlockBaseApiUrl(courseSectionVerticalMock.xblock_info.id))
      .reply(200, {
        ...courseSectionVerticalMock,
      });
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          user_partition_info: {
            selected_partition_index: 0,
            selected_groups_label: 'Group A',
            selectable_partitions: [{
              id: 10,
              name: 'Content Groups',
              scheme: 'cohort',
              groups: [
                {
                  deleted: false,
                  id: 1,
                  name: 'Group A',
                  selected: true,
                },
                {
                  deleted: false,
                  id: 2,
                  name: 'Group B',
                  selected: false,
                },
                {
                  deleted: false,
                  id: 3,
                  name: 'Group C',
                  selected: false,
                },
              ],
            }],
          },
        },
      });
    await loadCourseSectionVertical(queryClient, mockBlockId);

    // Move to settings
    expect(await screen.findByRole('heading', { name: /draft \(unpublished changes\)/i })).toBeInTheDocument();
    const settingsTab = screen.getByRole('tab', { name: /settings/i });
    expect(settingsTab).toBeInTheDocument();
    await user.click(settingsTab);

    // Select groub
    const groupCombobox = screen.getByTestId('group-type-select');
    await user.selectOptions(groupCombobox, 'Content Groups');
    await user.click(screen.getByRole('checkbox', { name: /Group A/i }));
    await user.click(screen.getByRole('checkbox', { name: /Group B/i }));
    await user.click(screen.getByRole('button', { name: /Save changes/i }));

    // Check that the group access is being updated
    await waitFor(() => {
      expect(axiosMock.history.post.length).toBeGreaterThan(0);
    });

    expect(axiosMock.history.post[0].url).toBe(getXBlockBaseApiUrl(courseSectionVerticalMock.xblock_info.id));
    expect(axiosMock.history.post[0].data).toMatch(/"group_access":\{"10":\[1,2\]\}/);
  });

  it('should one group in the visibility field in the unit sidebar', async () => {
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: 'true',
    });
    render(<RootWrapper />);

    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
      });
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          user_partition_info: {
            selected_partition_index: 0,
            selected_groups_label: 'Group A',
            selectable_partitions: [{
              id: 10,
              name: 'Content Groups',
              scheme: 'cohort',
              groups: [
                {
                  deleted: false,
                  id: 1,
                  name: 'Group A',
                  selected: true,
                },
                {
                  deleted: false,
                  id: 2,
                  name: 'Group B',
                  selected: false,
                },
                {
                  deleted: false,
                  id: 3,
                  name: 'Group C',
                  selected: false,
                },
              ],
            }],
          },
        },
      });
    await loadCourseSectionVertical(queryClient, mockBlockId);
    expect(await screen.findByRole('heading', { name: /draft \(unpublished changes\)/i })).toBeInTheDocument();
    expect(await screen.findByText(/this unit is restricted to group a and staff/i)).toBeInTheDocument();
  });

  it('should multiple groups in the visibility field in the unit sidebar', async () => {
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: 'true',
    });
    render(<RootWrapper />);

    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
      });
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          user_partition_info: {
            selected_partition_index: 0,
            selected_groups_label: 'Group A, Group B, Group C',
            selectable_partitions: [{
              id: 10,
              name: 'Content Groups',
              scheme: 'cohort',
              groups: [
                {
                  deleted: false,
                  id: 1,
                  name: 'Group A',
                  selected: true,
                },
                {
                  deleted: false,
                  id: 2,
                  name: 'Group B',
                  selected: true,
                },
                {
                  deleted: false,
                  id: 3,
                  name: 'Group C',
                  selected: true,
                },
              ],
            }],
          },
        },
      });
    await loadCourseSectionVertical(queryClient, mockBlockId);
    expect(await screen.findByRole('heading', { name: /draft \(unpublished changes\)/i })).toBeInTheDocument();
    expect(await screen.findByText(/access restrictions applied/i)).toBeInTheDocument();
    expect(
      await screen.findByText(
        /access to some content in this unit is restricted to specific groups of learners\./i,
      ),
    ).toBeInTheDocument();
  });

  it('should render never published state in the unit sidebar', async () => {
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: 'true',
    });
    render(<RootWrapper />);

    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
      });
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          published: false,
          released_to_students: false,
          currently_visible_to_students: false,
        },
      });
    await loadCourseSectionVertical(queryClient, mockBlockId);

    // Move to settings
    expect(await screen.findByRole('heading', { name: /draft \(never published\)/i })).toBeInTheDocument();
  });

  it('displays the scheduled state in the status bar', async () => {
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: 'true',
    });
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          currently_visible_to_students: false,
          published: true,
        },
      });
    await loadCourseSectionVertical(queryClient, mockBlockId);
    render(<RootWrapper />);
    expect(await screen.findByText('Scheduled')).toBeInTheDocument();
  });

  it('displays the draft changes state in the status bar', async () => {
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: 'true',
    });
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          published: true,
          has_changes: true,
        },
      });
    await loadCourseSectionVertical(queryClient, mockBlockId);
    render(<RootWrapper />);
    expect(await screen.findByText('Unpublished changes')).toBeInTheDocument();
  });

  it('displays discussions enabled label in the status bar', async () => {
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: 'true',
    });
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          discussion_enabled: true,
        },
      });
    await loadCourseSectionVertical(queryClient, mockBlockId);
    render(<RootWrapper />);
    expect(await screen.findByText('Discussions Enabled')).toBeInTheDocument();
  });

  it('displays group access with one group in the status bar', async () => {
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: 'true',
    });
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          user_partition_info: {
            selected_partition_index: 0,
            selected_groups_label: 'Visibility group 1',
            selectable_partitions: [{
              id: 10,
              name: 'Content Groups',
              scheme: 'cohort',
              groups: [
                {
                  deleted: false,
                  id: 1,
                  name: 'Visibility group 1',
                  selected: true,
                },
                {
                  deleted: false,
                  id: 2,
                  name: 'Visibility group 2',
                  selected: false,
                },
                {
                  deleted: false,
                  id: 3,
                  name: 'Visibility group 3',
                  selected: false,
                },
              ],
            }],
          },
        },
      });
    await loadCourseSectionVertical(queryClient, mockBlockId);
    render(<RootWrapper />);
    expect(await screen.findByText('Access: Visibility group 1')).toBeInTheDocument();
  });

  it('displays group access with multiple groups in the status bar', async () => {
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: 'true',
    });
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          user_partition_info: {
            selected_partition_index: 0,
            selected_groups_label: 'Visibility group 1, Visibility group 2, Visibility group 3',
            selectable_partitions: [{
              id: 10,
              name: 'Content Groups',
              scheme: 'cohort',
              groups: [
                {
                  deleted: false,
                  id: 1,
                  name: 'Visibility group 1',
                  selected: true,
                },
                {
                  deleted: false,
                  id: 2,
                  name: 'Visibility group 2',
                  selected: true,
                },
                {
                  deleted: false,
                  id: 3,
                  name: 'Visibility group 3',
                  selected: true,
                },
              ],
            }],
          },
        },
      });
    await loadCourseSectionVertical(queryClient, mockBlockId);
    render(<RootWrapper />);
    expect(await screen.findByText('Access: 3 Groups')).toBeInTheDocument();
  });

  it('opens the align sidebar on postMessage event', async () => {
    mergeAppConfig(appId, {
      ENABLE_TAGGING_TAXONOMY_PAGES: 'true',
      ENABLE_UNIT_PAGE_NEW_DESIGN: 'true',
    });

    render(<RootWrapper />);

    await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);

    simulatePostMessageEvent(messageTypes.openManageTags, { contentId: mockContentData.textXBlock });

    await screen.findByText('Align');
    await screen.findByText(mockContentData.textXBlockData.displayName);
  });

  describe('Add sidebar', () => {
    let user;

    const searchEndpoint = 'http://mock.meilisearch.local/multi-search';
    const searchResult = {
      ...mockResult,
      results: [
        {
          ...mockResult.results[0],
          hits: mockResult.results[0].hits.slice(0, 10),
        },
        {
          ...mockResult.results[1],
        },
      ],
    };

    beforeEach(async () => {
      mergeAppConfig(appId, {
        ENABLE_UNIT_PAGE_NEW_DESIGN: 'true',
      });

      // The Meilisearch client-side API uses fetch, not Axios.
      fetchMock.mockReset();
      fetchMock.post(searchEndpoint, (_url, req) => {
        const requestData = JSON.parse((req.body ?? '') as string);
        const query = requestData?.queries[0]?.q ?? '';
        // We have to replace the query (search keywords) in the mock results with the actual query,
        // because otherwise Instantsearch will update the UI and change the query,
        // leading to unexpected results in the test cases.
        const newMockResult = { ...searchResult };
        newMockResult.results[0].query = query;
        // And fake the required '_formatted' fields; it contains the highlighting <mark>...</mark> around matched words
        // eslint-disable-next-line no-underscore-dangle, no-param-reassign
        newMockResult.results[0]?.hits.forEach((hit) => {
          hit._formatted = { ...hit };
        });
        return newMockResult;
      });

      axiosMock
        .onPost(postXBlockBaseApiUrl())
        .reply(200, courseCreateXblockMock);

      user = userEvent.setup();
      render(<RootWrapper />);

      // Moving to the add sidebar
      const sidebarToggle = await screen.findByTestId('sidebar-toggle');
      // oxlint-disable-next-line jest/no-standalone-expect - expect() does work correctly inside beforeEach()
      expect(sidebarToggle).toBeInTheDocument();
      const addButton = await within(sidebarToggle).findByRole('button', { name: 'Add' });
      // oxlint-disable-next-line jest/no-standalone-expect - expect() does work correctly inside beforeEach()
      expect(addButton).toBeInTheDocument();
      await user.click(addButton);
    });

    it('renders the add sidebar component without any errors', async () => {
      // Check add new tab content
      expect(await screen.findByRole('button', { name: 'Video' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Drag Drop' })).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: 'Add New' })).toBeInTheDocument();
      const textCollapsible = screen.getByTestId('html-collapsible');
      expect(textCollapsible).toBeInTheDocument();
      const openResponseCollapsible = screen.getByTestId('openassessment-collapsible');
      expect(openResponseCollapsible).toBeInTheDocument();
      const problemCollapsible = screen.getByTestId('problem-collapsible');
      expect(problemCollapsible).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Problem Bank' })).toBeInTheDocument();

      // Check text templates
      await user.click(within(textCollapsible).getByText(/text/i));
      expect(within(textCollapsible).getByText('Raw HTML')).toBeInTheDocument();
      expect(within(textCollapsible).getByText('IFrame Tool')).toBeInTheDocument();
      expect(within(textCollapsible).getByText('Anonymous User ID')).toBeInTheDocument();
      expect(within(textCollapsible).getByText('Announcement')).toBeInTheDocument();

      // Check Open response templates
      await user.click(within(openResponseCollapsible).getByText(/open response/i));
      expect(within(openResponseCollapsible).getByText('Peer Assessment Only')).toBeInTheDocument();
      expect(within(openResponseCollapsible).getByText('Self Assessment Only')).toBeInTheDocument();
      expect(within(openResponseCollapsible).getByText('Staff Assessment Only')).toBeInTheDocument();
      expect(within(openResponseCollapsible).getByText('Self Assessment to Peer Assessment')).toBeInTheDocument();
      expect(within(openResponseCollapsible).getByText('Self Assessment to Staff Assessment')).toBeInTheDocument();

      // Check problem templates
      await user.click(within(problemCollapsible).getByText(/problem/i));
      expect(within(problemCollapsible).getByText('Single select')).toBeInTheDocument();
      expect(within(problemCollapsible).getByText('Multi-select')).toBeInTheDocument();
      expect(within(problemCollapsible).getByText('Dropdown')).toBeInTheDocument();
      expect(within(problemCollapsible).getByText('Text input')).toBeInTheDocument();
      expect(within(problemCollapsible).getByText('Advanced Problem')).toBeInTheDocument();

      // Check Advanced blocks
      const advancedButton = screen.getByRole('button', { name: 'Advanced' });
      expect(advancedButton).toBeInTheDocument();
      await user.click(advancedButton);
      expect(await screen.findByRole('button', { name: 'Annotation' })).toBeInTheDocument();
      expect(await screen.findByRole('button', { name: 'Video' })).toBeInTheDocument();
      const backButton = screen.getByRole('button', { name: 'Back' });
      expect(backButton).toBeInTheDocument();
      await user.click(backButton);
      expect(await screen.findByRole('button', { name: 'Advanced' })).toBeInTheDocument();

      // Check existing tab content
      const existingTab = screen.getByRole('tab', { name: 'Add Existing' });
      expect(existingTab).toBeInTheDocument();
      await user.click(existingTab);
      expect(await screen.findByRole('button', { name: 'All libraries' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'See more' })).toBeInTheDocument();
      expect(screen.getByRole('search')).toBeInTheDocument();
    });

    [
      {
        name: 'Video',
        blockType: 'video',
      },
      {
        name: 'Drag Drop',
        blockType: 'drag-and-drop-v2',
      },
      {
        name: 'Problem Bank',
        blockType: 'itembank',
      },
    ].forEach(({ name, blockType }) => {
      it(`calls appropriate handlers on new button click for ${name} block`, async () => {
        const blockButton = await screen.findByRole('button', { name });
        expect(blockButton).toBeInTheDocument();

        await user.click(blockButton);
        await waitFor(() => {
          expect(axiosMock.history.post.length).toBe(1);
        });
        expect(axiosMock.history.post[0].url).toBe(postXBlockBaseApiUrl());
        expect(JSON.parse(axiosMock.history.post[0].data)).toMatchObject({
          category: blockType,
          parent_locator: mockBlockId,
          type: blockType,
        });
      });
    });

    // Games has a built-in editor, so after the block is created that editor
    // opens on it, as it does for Text and Problem. Other advanced blocks are
    // only created (see the cases below).
    it('creates a Games block and opens the built-in editor on it', async () => {
      const settingsUrl = `${getSiteConfig().cmsBaseUrl}/xblock/${courseCreateXblockMock.locator}/handler/get_settings`;
      axiosMock.onPost(settingsUrl).reply(200, {});

      await user.click(await screen.findByRole('button', { name: 'Advanced' }));
      await user.click(await screen.findByRole('button', { name: 'Games' }));

      await waitFor(() => {
        expect(axiosMock.history.post.map((request) => request.url)).toContain(postXBlockBaseApiUrl());
      });
      expect(JSON.parse(axiosMock.history.post[0].data)).toMatchObject({ type: 'games', parent_locator: mockBlockId });
      // The editor loads the new block's settings: it opened, on that block.
      await waitFor(() => {
        expect(axiosMock.history.post.map((request) => request.url)).toContain(settingsUrl);
      });
    });

    [
      {
        name: 'Text',
        blockType: 'html',
        templates: [
          {
            name: 'Raw HTML',
            boilerplate: 'raw.yaml',
          },
          {
            name: 'IFrame Tool',
            boilerplate: 'iframe.yaml',
          },
          {
            name: 'Anonymous User ID',
            boilerplate: 'anon_user_id.yaml',
          },
          {
            name: 'Announcement',
            boilerplate: 'announcement.yaml',
          },
        ],
      },
      {
        name: 'Open Response',
        blockType: 'openassessment',
        templates: [
          {
            name: 'Peer Assessment Only',
            boilerplate: 'peer-assessment',
          },
          {
            name: 'Self Assessment Only',
            boilerplate: 'self-assessment',
          },
          {
            name: 'Staff Assessment Only',
            boilerplate: 'staff-assessment',
          },
          {
            name: 'Self Assessment to Peer Assessment',
            boilerplate: 'self-to-peer',
          },
          {
            name: 'Self Assessment to Staff Assessment',
            boilerplate: 'self-to-staff',
          },
        ],
      },
    ].forEach(({ name, blockType, templates }) => {
      templates.forEach((template) => {
        it(`calls appropriate handlers on new button click for ${name} block with ${template.name} template`, async () => {
          const collapsible = screen.getByTestId(`${blockType}-collapsible`);
          expect(collapsible).toBeInTheDocument();
          await user.click(within(collapsible).getByText(name));
          const templateButton = within(collapsible).getByText(template.name);
          expect(templateButton).toBeInTheDocument();
          await user.click(templateButton);

          await waitFor(() => {
            expect(axiosMock.history.post[0].url).toBe(postXBlockBaseApiUrl());
          });

          expect(JSON.parse(axiosMock.history.post[0].data)).toEqual({
            category: blockType,
            parent_locator: mockBlockId,
            boilerplate: template.boilerplate,
            ...(blockType !== 'openassessment' ? { type: blockType } : {}),
          });
        });
      });
    });

    [
      {
        name: 'Annotation',
        blockType: 'annotatable',
      },
      {
        name: 'Video',
        blockType: 'videoalpha',
      },
    ].forEach(({ name, blockType }) => {
      it(`calls appropriate handlers on new button click for Advanced ${name} block`, async () => {
        const advancedButton = await screen.findByRole('button', { name: 'Advanced' });
        expect(advancedButton).toBeInTheDocument();
        await user.click(advancedButton);

        const blockButton = await screen.findByRole('button', { name });
        expect(blockButton).toBeInTheDocument();
        await user.click(blockButton);

        await waitFor(() => {
          expect(axiosMock.history.post.length).toBe(1);
        });
        expect(axiosMock.history.post[0].url).toBe(postXBlockBaseApiUrl());
        expect(JSON.parse(axiosMock.history.post[0].data)).toMatchObject({
          category: blockType,
          parent_locator: mockBlockId,
          type: blockType,
        });
      });
    });

    it('calls appropriate handlers on existing button click', async () => {
      // Check existing tab content
      await user.click(await screen.findByRole('tab', { name: 'Add Existing' }));

      // Add text
      const textCard = await screen.findByText(/introduction to testing/i);
      expect(textCard).toBeInTheDocument();
      await user.click(textCard);
      const addButton = await screen.findByRole('button', { name: 'Add to Course' });
      expect(addButton).toBeInTheDocument();
      await user.click(addButton);

      await waitFor(() => {
        expect(axiosMock.history.post.length).toBe(1);
      });
      expect(axiosMock.history.post[0].url).toBe(postXBlockBaseApiUrl());
      expect(JSON.parse(axiosMock.history.post[0].data)).toEqual({
        category: 'html',
        parent_locator: mockBlockId,
        library_content_key: 'lb:Axim:TEST:html:571fe018-f3ce-45c9-8f53-5dafcb422fdd',
        type: 'library_v2',
      });
    });
  });

  it('not render add sidebar in units from libraries (read-only)', async () => {
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: 'true',
    });
    render(<RootWrapper />);

    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          upstreamInfo: {
            ...courseSectionVerticalMock.xblock_info,
            upstreamRef: 'lct:org:lib:unit:unit-1',
            upstreamLink: 'some-link',
          },
        },
      });
    await loadCourseSectionVertical(queryClient, mockBlockId);

    expect(await screen.findByText(messages.alertLibraryUnitReadOnlyLinkText.defaultMessage)).toBeInTheDocument();

    // Does not render the "Add Components" section
    expect(screen.queryByText(addComponentMessages.title.defaultMessage)).not.toBeInTheDocument();

    // Does not render the Add button in the header to open the add sidebar
    expect(screen.queryByText('Add')).not.toBeInTheDocument();

    // Does not render the Add button in the navbar.
    const sidebarToggle = await screen.findByTestId('sidebar-toggle');
    expect(sidebarToggle).toBeInTheDocument();
    expect(within(sidebarToggle).queryByRole('button', { name: 'Add' })).not.toBeInTheDocument();
  });

  it('opens the component info sidebar on postMessage event', async () => {
    mergeAppConfig(appId, {
      ENABLE_UNIT_PAGE_NEW_DESIGN: 'true',
    });

    axiosMock
      .onGet(getXBlockApiUrl(mockContentData.textXBlock))
      .reply(200, mockContentData.textXBlockData);

    render(<RootWrapper />);

    await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);

    simulatePostMessageEvent(messageTypes.xblockSelected, {
      contentId: mockContentData.textXBlock,
    });

    await screen.findByText(mockContentData.textXBlockData.displayName);
  });

  describe('ComponentInfoSidebar menus', () => {
    const componentId = mockContentData.textXBlock;
    const componentData = {
      displayName: 'Text XBlock 1',
      category: 'html',
      id: componentId,
      actions: { duplicable: true, deletable: true, draggable: false },
      upstreamInfo: null,
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const renderComponentSidebar = async (data: any = componentData) => {
      mergeAppConfig(appId, { ENABLE_UNIT_PAGE_NEW_DESIGN: 'true' });
      axiosMock.onGet(getXBlockApiUrl(componentId)).reply(200, data);
      render(<RootWrapper />);
      await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
      simulatePostMessageEvent(messageTypes.xblockSelected, { contentId: componentId });
      await screen.findByText(data.displayName);
    };

    it('duplicates component from sidebar menu', async () => {
      const user = userEvent.setup();
      await renderComponentSidebar();

      const menuToggle = await screen.findByRole('button', { name: 'Item Menu' });
      fireEvent.click(menuToggle);

      axiosMock
        .onPost(postXBlockBaseApiUrl())
        .reply(200, { locator: 'new-block-id' });
      axiosMock
        .onGet(getCourseVerticalChildrenApiUrl(mockBlockId))
        .reply(200, courseVerticalChildrenMock);

      const duplicateBtn = await screen.findByText('Duplicate');
      await user.click(duplicateBtn);

      await waitFor(() => {
        expect(axiosMock.history.post.length).toBe(1);
      });
      expect(axiosMock.history.post[0].url).toBe(postXBlockBaseApiUrl());
      expect(JSON.parse(axiosMock.history.post[0].data).duplicate_source_locator).toBe(componentId);
    });

    it('opens delete modal and deletes component from sidebar menu', async () => {
      const user = userEvent.setup();
      // Like the app: components mounted again don't refetch a query loaded less than an hour ago.
      queryClient.setDefaultOptions({ queries: { retry: false, staleTime: 60 * 60_000 } });
      await renderComponentSidebar();

      const menuToggle = await screen.findByRole('button', { name: 'Item Menu' });
      fireEvent.click(menuToggle);

      const deleteBtn = await screen.findByText('Delete');
      await user.click(deleteBtn);

      expect(await screen.findByRole('dialog')).toBeInTheDocument();

      axiosMock
        .onDelete(getXBlockBaseApiUrl(componentId))
        .reply(200, {});
      axiosMock
        .onGet(getCourseVerticalChildrenApiUrl(mockBlockId))
        .reply(200, courseVerticalChildrenMock);

      const confirmBtn = await screen.findByRole('button', { name: /^delete$/i });
      axiosMock.resetHistory();
      await user.click(confirmBtn);

      await waitFor(() => {
        expect(axiosMock.history.delete.length).toBe(1);
      });
      expect(axiosMock.history.delete[0].url).toBe(getXBlockBaseApiUrl(componentId));

      // The unit and its children are loaded again, once each
      const unitRequests = () =>
        axiosMock.history.get.map((request) => request.url).filter((url) => (
          [getCourseSectionVerticalApiUrl(mockBlockId), getCourseVerticalChildrenApiUrl(mockBlockId)].includes(url)
        ));
      await waitFor(() =>
        expect(unitRequests()).toEqual(expect.arrayContaining([
          getCourseSectionVerticalApiUrl(mockBlockId),
          getCourseVerticalChildrenApiUrl(mockBlockId),
        ]))
      );
      await screen.findByTitle(xblockContainerIframeMessages.xblockIframeTitle.defaultMessage);
      expect(unitRequests()).toHaveLength(2);
    });

    it('opens move modal from sidebar menu', async () => {
      const user = userEvent.setup();
      await renderComponentSidebar();

      const menuToggle = await screen.findByRole('button', { name: 'Item Menu' });
      fireEvent.click(menuToggle);

      const moveBtn = await screen.findByText('Move');
      await user.click(moveBtn);

      expect(
        await screen.findByText(
          moveModalMessages.moveModalTitle.defaultMessage.replace('{displayName}', componentData.displayName),
        ),
      ).toBeInTheDocument();
    });

    it('opens unlink modal and unlinks component from sidebar menu', async () => {
      const user = userEvent.setup();
      const componentWithUpstream = {
        ...componentData,
        actions: { ...componentData.actions, unlinkable: true },
        upstreamInfo: { upstreamRef: 'lb:org:lib:html:block-id' },
      };
      await renderComponentSidebar(componentWithUpstream);

      axiosMock.onDelete(getDownstreamApiUrl(componentId)).reply(200, {});
      axiosMock.onGet(getCourseVerticalChildrenApiUrl(mockBlockId)).reply(200, courseVerticalChildrenMock);

      const menuToggle = await screen.findByRole('button', { name: 'Item Menu' });
      fireEvent.click(menuToggle);

      const unlinkBtn = await screen.findByText('Unlink from Library');
      await user.click(unlinkBtn);

      const confirmBtn = await screen.findByRole('button', { name: /confirm unlink/i });
      await user.click(confirmBtn);

      await waitFor(() => {
        expect(axiosMock.history.delete.length).toBe(1);
      });
      expect(axiosMock.history.delete[0].url).toBe(getDownstreamApiUrl(componentId));
    });

    it('navigates to library when clicking View in Library from sidebar menu', async () => {
      const user = userEvent.setup();
      const upstreamRef = 'lb:org:lib:html:block-id';
      const componentWithUpstream = {
        ...componentData,
        upstreamInfo: { upstreamRef },
      };
      await renderComponentSidebar(componentWithUpstream);

      const menuToggle = await screen.findByRole('button', { name: 'Item Menu' });
      fireEvent.click(menuToggle);

      const viewLibBtn = await screen.findByText('View in Library');
      await user.click(viewLibBtn);

      expect(mockedUsedNavigate).toHaveBeenCalledWith(
        expect.stringContaining('/library/'),
      );
    });
  });

  describe('UnitInfoSidebar menus', () => {
    const unitId = courseSectionVerticalMock.xblock_info.id;
    const upstreamRef = 'lb:org:lib:vertical:unit-id';

    const unitItemData = {
      id: unitId,
      displayName: courseSectionVerticalMock.xblock_info.display_name,
      category: 'vertical',
      actions: { deletable: true, duplicable: false, draggable: false },
      upstreamInfo: null,
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const renderUnitInfoSidebar = async (itemData: any = unitItemData) => {
      mergeAppConfig(appId, { ENABLE_UNIT_PAGE_NEW_DESIGN: 'true' });
      axiosMock.onGet(getXBlockApiUrl(unitId)).reply(200, itemData);
      render(<RootWrapper />);
      // Wait for the Details tab which is unique to the new unit info sidebar
      await screen.findByRole('tab', { name: /details/i });
      await screen.findByRole('button', { name: 'Item Menu' });
    };

    it('opens delete modal and deletes unit from sidebar menu', async () => {
      const user = userEvent.setup();
      await renderUnitInfoSidebar();

      const menuToggle = screen.getByRole('button', { name: 'Item Menu' });
      fireEvent.click(menuToggle);

      const deleteBtn = await screen.findByText('Delete');
      await user.click(deleteBtn);

      expect(await screen.findByRole('dialog')).toBeInTheDocument();

      axiosMock.onDelete(getXBlockBaseApiUrl(unitId)).reply(200, {});

      const confirmBtn = await screen.findByRole('button', { name: /^delete$/i });
      await user.click(confirmBtn);

      await waitFor(() => {
        expect(axiosMock.history.delete.length).toBe(1);
      });
      expect(axiosMock.history.delete[0].url).toBe(getXBlockBaseApiUrl(unitId));
      expect(mockedUsedNavigate).toHaveBeenCalledWith(`/course/${courseId}`);
    });

    it('opens unlink modal and unlinks unit from sidebar menu', async () => {
      const user = userEvent.setup();
      const unitWithUpstream = {
        ...unitItemData,
        actions: { ...unitItemData.actions, unlinkable: true },
        upstreamInfo: { upstreamRef },
      };
      axiosMock
        .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
        .reply(200, {
          ...courseSectionVerticalMock,
          xblock_info: {
            ...courseSectionVerticalMock.xblock_info,
            upstream_info: { upstream_ref: upstreamRef },
            actions: {
              ...courseSectionVerticalMock.xblock_info.actions,
              unlinkable: true,
            },
          },
        });
      await loadCourseSectionVertical(queryClient, mockBlockId);
      await renderUnitInfoSidebar(unitWithUpstream);

      axiosMock.onDelete(getDownstreamApiUrl(unitId)).reply(200, {});

      const menuToggle = screen.getByRole('button', { name: 'Item Menu' });
      fireEvent.click(menuToggle);

      const unlinkBtn = await screen.findByText('Unlink from Library');
      await user.click(unlinkBtn);

      const confirmBtn = await screen.findByRole('button', { name: /confirm unlink/i });
      await user.click(confirmBtn);

      await waitFor(() => {
        expect(axiosMock.history.delete.length).toBe(1);
      });
      expect(axiosMock.history.delete[0].url).toBe(getDownstreamApiUrl(unitId));
    });

    it('navigates to library when clicking View in Library from sidebar menu', async () => {
      const user = userEvent.setup();
      const unitWithUpstream = {
        ...unitItemData,
        upstreamInfo: { upstreamRef },
      };
      axiosMock
        .onGet(getCourseSectionVerticalApiUrl(mockBlockId))
        .reply(200, {
          ...courseSectionVerticalMock,
          xblock_info: {
            ...courseSectionVerticalMock.xblock_info,
            upstream_info: { upstream_ref: upstreamRef },
          },
        });
      await loadCourseSectionVertical(queryClient, mockBlockId);
      await renderUnitInfoSidebar(unitWithUpstream);

      const menuToggle = screen.getByRole('button', { name: 'Item Menu' });
      fireEvent.click(menuToggle);

      const viewLibBtn = await screen.findByText('View in Library');
      await user.click(viewLibBtn);

      expect(mockedUsedNavigate).toHaveBeenCalledWith(
        expect.stringContaining('/library/'),
      );
    });

    it('copies location ID to clipboard when Copy Location ID is clicked from sidebar menu', async () => {
      const user = userEvent.setup();
      const writeText = jest.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText },
        writable: true,
        configurable: true,
      });
      await renderUnitInfoSidebar();

      const menuToggle = screen.getByRole('button', { name: 'Item Menu' });
      fireEvent.click(menuToggle);

      const copyLocationBtn = await screen.findByText('Copy Location ID');
      await user.click(copyLocationBtn);

      expect(writeText).toHaveBeenCalledWith('867dddb6f55d410caaa9c1eb9c6743ec');
    });
  });
});
