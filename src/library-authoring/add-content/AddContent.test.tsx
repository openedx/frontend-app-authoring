import MockAdapter from 'axios-mock-adapter/types';
import userEvent from '@testing-library/user-event';
import { getConfig } from '@edx/frontend-platform';

import { mockClipboardEmpty, mockClipboardHtml } from '@src/generic/data/api.mock';
import {
  fireEvent,
  render as baseRender,
  screen,
  waitFor,
  initializeMocks,
  within,
} from '@src/testUtils';
import * as textEditorHooks from '@src/editors/containers/TextEditor/hooks';
import editorCmsApi from '@src/editors/data/services/cms/api';
import { ToastActionData } from '@src/generic/toast-context';

import {
  mockContentLibrary,
  mockBlockTypesMetadata,
  mockXBlockFields,
} from '../data/api.mocks';
import * as libraryApi from '../data/api';
import {
  getContentLibraryApiUrl,
  getCreateLibraryBlockUrl,
  getLibraryCollectionItemsApiUrl,
  getLibraryContainerChildrenApiUrl,
  getLibraryPasteClipboardUrl,
  getXBlockFieldsApiUrl,
} from '../data/api';
import { LibraryProvider } from '../common/context/LibraryContext';
import AddContent from './AddContent';
import messages from './messages';
import { ComponentEditorModal } from '../components/ComponentEditorModal';

// mockCreateLibraryBlock.applyMock();

// Mocks for ComponentEditorModal to work in tests.

const { libraryId } = mockContentLibrary;
const render = (collectionId?: string) => {
  const params: { libraryId: string; collectionId?: string; } = { libraryId, collectionId };
  return baseRender(<AddContent />, {
    path: '/library/:libraryId/collection/:collectionId?',
    params,
    extraWrapper: ({ children }) => (
      <LibraryProvider
        libraryId={libraryId}
      >
        {children}
        <ComponentEditorModal />
      </LibraryProvider>
    ),
  });
};
const renderWithContainer = (containerId: string, containerType: 'unit' | 'section' | 'subsection' = 'unit') => {
  const params: { libraryId: string; containerId?: string; } = { libraryId, containerId };
  return baseRender(<AddContent />, {
    path: `/library/:libraryId/${containerType}/:containerId?`,
    params,
    extraWrapper: ({ children }) => (
      <LibraryProvider
        libraryId={libraryId}
      >
        {children}
        <ComponentEditorModal />
      </LibraryProvider>
    ),
  });
};

let axiosMock: MockAdapter;
let mockShowToast: (message: string, action?: ToastActionData) => void;

describe('<AddContent />', () => {
  beforeEach(() => {
    const mocks = initializeMocks();
    axiosMock = mocks.axiosMock;
    mockShowToast = mocks.mockShowToast;
    axiosMock.onGet(getContentLibraryApiUrl(libraryId)).reply(200, {});
    jest.spyOn(textEditorHooks, 'getContent').mockImplementation(() => () => '<p>Edited HTML content</p>');
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });
  it('should render content buttons', async () => {
    mockBlockTypesMetadata.applyMock();
    mockClipboardEmpty.applyMock();
    render();
    expect(screen.queryByRole('button', { name: /collection/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /text/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /problem/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /open response/i })).toBeInTheDocument(); // Excluded from MVP
    expect(screen.queryByRole('button', { name: /drag drop/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /video/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /copy from clipboard/i })).not.toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /advanced \/ other/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /existing library content/i })).not.toBeInTheDocument();
  });

  it('identifies each button by block type and groups the two sections', async () => {
    mockBlockTypesMetadata.applyMock();
    mockClipboardEmpty.applyMock();
    render();

    // Language-independent identity: name/value carry the block type, not the label.
    expect(screen.getByRole('button', { name: /collection/i })).toHaveAttribute('name', 'collection');
    expect(screen.getByRole('button', { name: /collection/i })).toHaveAttribute('value', 'collection');
    expect(screen.getByRole('button', { name: /^text$/i })).toHaveAttribute('value', 'html');
    expect(screen.getByRole('button', { name: /problem/i })).toHaveAttribute('name', 'problem');
    expect(screen.getByRole('button', { name: /problem/i })).toHaveAttribute('value', 'problem');
    expect(screen.getByRole('button', { name: /drag drop/i })).toHaveAttribute('value', 'drag-and-drop-v2');

    const containersGroup = screen.getByRole('group', { name: /containers and existing content/i });
    const componentsGroup = screen.getByRole('group', { name: /^components$/i });
    expect(within(containersGroup).getByRole('button', { name: /collection/i })).toBeInTheDocument();
    expect(within(containersGroup).queryByRole('button', { name: /problem/i })).not.toBeInTheDocument();
    expect(within(componentsGroup).getByRole('button', { name: /problem/i })).toBeInTheDocument();
    expect(within(componentsGroup).queryByRole('button', { name: /collection/i })).not.toBeInTheDocument();
  });

  it('should render advanced content buttons', async () => {
    mockBlockTypesMetadata.applyMock();
    mockClipboardEmpty.applyMock();
    render();

    const advancedButton = await screen.findByRole('button', { name: /advanced \/ other/i });
    fireEvent.click(advancedButton);

    expect(await screen.findByRole('button', { name: /poll/i })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /survey/i })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /google document/i })).toBeInTheDocument();
  });

  it('should return to content view fron advanced block creation view', async () => {
    mockBlockTypesMetadata.applyMock();
    mockClipboardEmpty.applyMock();
    render();

    const advancedButton = await screen.findByRole('button', { name: /advanced \/ other/i });
    fireEvent.click(advancedButton);

    expect(await screen.findByRole('button', { name: /poll/i })).toBeInTheDocument();

    const returnButton = screen.getByRole('button', { name: /back to list/i });
    fireEvent.click(returnButton);

    expect(screen.queryByRole('button', { name: /text/i })).toBeInTheDocument();
  });

  it('should create an advanced content', async () => {
    mockBlockTypesMetadata.applyMock();
    mockClipboardEmpty.applyMock();
    const url = getCreateLibraryBlockUrl(libraryId);
    axiosMock.onPost(url).reply(200);
    render();

    const advancedButton = await screen.findByRole('button', { name: /advanced \/ other/i });
    fireEvent.click(advancedButton);

    const surveyButton = await screen.findByRole('button', { name: /survey/i });
    fireEvent.click(surveyButton);

    await waitFor(() => expect(axiosMock.history.post[0].url).toEqual(url));
    await waitFor(() => expect(axiosMock.history.patch.length).toEqual(0));
  });

  // The Games editor works through the block's own handlers, so the block has
  // to exist before the editor opens. The other editors create it on Save.
  it('creates a Games block first, then opens its editor on the new block', async () => {
    mockClipboardEmpty.applyMock();
    jest.spyOn(libraryApi, 'getBlockTypes').mockResolvedValue([
      ...mockBlockTypesMetadata.blockTypesMetadata,
      { blockType: 'games', displayName: 'Games' },
    ]);
    const createUrl = getCreateLibraryBlockUrl(libraryId);
    const usageKey = 'lb:Axim:TEST:games:new-games-block';
    const settingsResolverUrl =
      `${getConfig().STUDIO_BASE_URL}/api/xblock/v2/xblocks/${usageKey}/handler_url/get_settings/`;
    axiosMock.onPost(createUrl).reply(200, { id: usageKey });
    axiosMock.onGet(settingsResolverUrl).reply(200, { handler_url: 'http://studio/handlers/get_settings' });
    axiosMock.onPost('http://studio/handlers/get_settings').reply(200, {});
    render();

    fireEvent.click(await screen.findByRole('button', { name: /advanced \/ other/i }));
    fireEvent.click(await screen.findByRole('button', { name: /games/i }));

    // Created before any editor opened...
    await waitFor(() => expect(axiosMock.history.post.map((r) => r.url)).toContain(createUrl));
    // ...and the editor then loads that block's settings, not an empty one's.
    await waitFor(() => expect(axiosMock.history.get.map((r) => r.url)).toContain(settingsResolverUrl));
    expect(mockShowToast).not.toHaveBeenCalled();
  });

  it('confirms with a toast when an advanced block with no editor here is created', async () => {
    mockBlockTypesMetadata.applyMock();
    mockClipboardEmpty.applyMock();
    const url = getCreateLibraryBlockUrl(libraryId);
    axiosMock.onPost(url).reply(200, { id: 'lb:Axim:TEST:survey:new-survey' });
    render();

    fireEvent.click(await screen.findByRole('button', { name: /advanced \/ other/i }));
    fireEvent.click(await screen.findByRole('button', { name: /survey/i }));

    await waitFor(() => expect(mockShowToast).toHaveBeenCalledWith(messages.successCreateMessage.defaultMessage));
  });

  it('should open the editor modal to create a content when the block is supported', async () => {
    mockClipboardEmpty.applyMock();
    const url = getCreateLibraryBlockUrl(libraryId);
    axiosMock.onPost(url).reply(200);

    render();

    const textButton = screen.getByRole('button', { name: /text/i });
    fireEvent.click(textButton);
    expect(await screen.findByRole('heading', { name: /Text/ })).toBeInTheDocument();
  });

  it('should create a content in a collection for editable blocks', async () => {
    mockClipboardEmpty.applyMock();
    const collectionId = 'some-collection-id';
    const url = getCreateLibraryBlockUrl(libraryId);
    const usageKey = mockXBlockFields.usageKeyNewHtml;
    const updateBlockUrl = getXBlockFieldsApiUrl(usageKey);
    const collectionComponentUrl = getLibraryCollectionItemsApiUrl(
      libraryId,
      collectionId,
    );
    // Mocks for ComponentEditorModal to work in tests.
    jest.spyOn(editorCmsApi, 'fetchCourseImages').mockImplementation(async () => ( // eslint-disable-next-line
      { data: { assets: [], start: 0, end: 0, page: 0, pageSize: 50, totalCount: 0 } }
    ));
    axiosMock.onPost(url).reply(200, {
      id: usageKey,
    });

    axiosMock.onPost(updateBlockUrl).reply(200, mockXBlockFields.dataHtml);
    axiosMock.onPatch(collectionComponentUrl).reply(200);
    render(collectionId);

    const textButton = screen.getByRole('button', { name: /text/i });
    fireEvent.click(textButton);

    // Component should be linked to Collection on saving the changes in the editor.
    const saveButton = screen.getByLabelText('Save changes and return to learning context');
    fireEvent.click(saveButton);
    await waitFor(() => expect(axiosMock.history.post[0].url).toEqual(url));
    await waitFor(() => expect(axiosMock.history.patch.length).toEqual(1));
    await waitFor(() => expect(axiosMock.history.patch[0].url).toEqual(collectionComponentUrl));
  });

  it('should render paste button if clipboard contains pastable xblock', async () => {
    // Simulate having an HTML block in the clipboard:
    const getClipboardSpy = mockClipboardHtml.applyMock();
    render();
    expect(getClipboardSpy).toHaveBeenCalled(); // Hmm, this is getting called three times! Refactor to use react-query.
    await waitFor(() => expect(screen.queryByRole('button', { name: /paste from clipboard/i })).toBeInTheDocument());
  });

  it('should paste content', async () => {
    userEvent.setup();
    // Simulate having an HTML block in the clipboard:
    const getClipboardSpy = mockClipboardHtml.applyMock();

    const pasteUrl = getLibraryPasteClipboardUrl(libraryId);
    axiosMock.onPost(pasteUrl).reply(200);

    render();

    expect(getClipboardSpy).toHaveBeenCalled(); // Hmm, this is getting called four times! Refactor to use react-query.

    const pasteButton = await screen.findByRole('button', { name: /paste from clipboard/i });
    await userEvent.click(pasteButton);

    await waitFor(() => expect(axiosMock.history.post[0].url).toEqual(pasteUrl));
  });

  it('should show error toast on paste failure', async () => {
    userEvent.setup();
    // Simulate having an HTML block in the clipboard:
    mockClipboardHtml.applyMock();

    const pasteUrl = getLibraryPasteClipboardUrl(libraryId);
    axiosMock.onPost(pasteUrl).reply(500, { block_type: 'Unsupported block type.' });

    render();
    const pasteButton = await screen.findByRole('button', { name: /paste from clipboard/i });
    await userEvent.click(pasteButton);

    await waitFor(() => expect(axiosMock.history.post[0].url).toEqual(pasteUrl));
    expect(mockShowToast).toHaveBeenCalledWith(
      'There was an error pasting the content: {"block_type":"Unsupported block type."}',
    );
  });

  it('should paste content inside a collection', async () => {
    userEvent.setup();
    // Simulate having an HTML block in the clipboard:
    const getClipboardSpy = mockClipboardHtml.applyMock();

    const pasteUrl = getLibraryPasteClipboardUrl(libraryId);
    const collectionId = 'some-collection-id';
    const collectionComponentUrl = getLibraryCollectionItemsApiUrl(
      libraryId,
      collectionId,
    );
    axiosMock.onPatch(collectionComponentUrl).reply(200);
    axiosMock.onPost(pasteUrl).reply(200, { id: 'some-component-id' });

    render(collectionId);

    expect(getClipboardSpy).toHaveBeenCalled(); // Hmm, this is getting called four times! Refactor to use react-query.

    const pasteButton = await screen.findByRole('button', { name: /paste from clipboard/i });
    await userEvent.click(pasteButton);

    await waitFor(() => expect(axiosMock.history.post.length).toEqual(1));
    expect(axiosMock.history.post[0].url).toEqual(pasteUrl);
    await waitFor(() => expect(axiosMock.history.patch.length).toEqual(1));
    expect(axiosMock.history.patch[0].url).toEqual(collectionComponentUrl);
  });

  it('should show error toast on linking failure', async () => {
    userEvent.setup();
    // Simulate having an HTML block in the clipboard:
    const getClipboardSpy = mockClipboardHtml.applyMock();

    const pasteUrl = getLibraryPasteClipboardUrl(libraryId);
    const collectionId = 'some-collection-id';
    const collectionComponentUrl = getLibraryCollectionItemsApiUrl(
      libraryId,
      collectionId,
    );
    axiosMock.onPatch(collectionComponentUrl).reply(500);
    axiosMock.onPost(pasteUrl).reply(200, { id: 'some-component-id' });

    render(collectionId);

    expect(getClipboardSpy).toHaveBeenCalled(); // Hmm, this is getting called four times! Refactor to use react-query.

    const pasteButton = await screen.findByRole('button', { name: /paste from clipboard/i });
    await userEvent.click(pasteButton);

    await waitFor(() => expect(axiosMock.history.post[0].url).toEqual(pasteUrl));
    await waitFor(() => expect(axiosMock.history.patch.length).toEqual(1));
    await waitFor(() => expect(axiosMock.history.patch[0].url).toEqual(collectionComponentUrl));
    expect(mockShowToast).toHaveBeenCalledWith('Failed to add content to collection.');
  });

  it('should stop user from pasting unsupported blocks and show toast', async () => {
    userEvent.setup();
    // Simulate having an HTML block in the clipboard:
    mockClipboardHtml.applyMock('conditional');

    const errMsg = 'Libraries do not support this type of content yet.';

    render();

    const pasteButton = await screen.findByRole('button', { name: /paste from clipboard/i });
    await userEvent.click(pasteButton);

    await waitFor(() => {
      expect(axiosMock.history.post.length).toEqual(0);
      expect(mockShowToast).toHaveBeenCalledWith(errMsg);
    });
  });

  test.each([
    {
      label: 'should handle failure to paste content',
      mockUrl: getLibraryPasteClipboardUrl(libraryId),
      mockResponse: undefined,
      expectedError: 'There was an error pasting the content.',
      buttonName: /paste from clipboard/i,
    },
    {
      label: 'should show detailed error in toast on paste failure',
      mockUrl: getLibraryPasteClipboardUrl(libraryId),
      mockResponse: ['library cannot have more than 100000 components'],
      expectedError: 'There was an error pasting the content: library cannot have more than 100000 components',
      buttonName: /paste from clipboard/i,
    },
  ])('$label', async ({
    mockUrl,
    mockResponse,
    buttonName,
    expectedError,
  }) => {
    userEvent.setup();
    axiosMock.onPost(mockUrl).reply(400, mockResponse);

    // Simulate having an HTML block in the clipboard:
    mockClipboardHtml.applyMock();

    render();
    const button = await screen.findByRole('button', { name: buttonName });
    await userEvent.click(button);

    await waitFor(() => {
      expect(axiosMock.history.post.length).toEqual(1);
    });
    expect(axiosMock.history.post[0].url).toEqual(mockUrl);
    expect(mockShowToast).toHaveBeenCalledWith(expectedError);
  });

  it('should not show collection, unit, section and subsection buttons when create component in unit', async () => {
    const unitId = 'lct:orf1:lib1:unit:test-1';
    renderWithContainer(unitId);

    expect(await screen.findByRole('button', { name: /existing library content/i })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Text' })).toBeInTheDocument();

    expect(screen.queryByRole('button', { name: 'Collection' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Unit' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Section' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Subsection' })).not.toBeInTheDocument();
  });

  it('should create a component in unit', async () => {
    const unitId = 'lct:orf1:lib1:unit:test-1';
    const usageKey = mockXBlockFields.usageKeyNewHtml;
    const createUrl = getCreateLibraryBlockUrl(libraryId);
    const updateBlockUrl = getXBlockFieldsApiUrl(usageKey);
    const linkUrl = getLibraryContainerChildrenApiUrl(unitId);

    axiosMock.onPost(createUrl).reply(200, {
      id: usageKey,
    });
    axiosMock.onPost(updateBlockUrl).reply(200, mockXBlockFields.dataHtml);
    axiosMock.onPost(linkUrl).reply(200);

    renderWithContainer(unitId);

    const textButton = screen.getByRole('button', { name: /text/i });
    fireEvent.click(textButton);

    // Component should be linked to Unit on saving the changes in the editor.
    const saveButton = screen.getByLabelText('Save changes and return to learning context');
    fireEvent.click(saveButton);

    await waitFor(() => expect(axiosMock.history.post.length).toEqual(3));
    expect(axiosMock.history.post[0].url).toEqual(createUrl);
    expect(axiosMock.history.post[1].url).toEqual(updateBlockUrl);
    expect(axiosMock.history.post[2].url).toEqual(linkUrl);
  });

  it('should show error on create a component in unit', async () => {
    const unitId = 'lct:orf1:lib1:unit:test-1';
    const usageKey = mockXBlockFields.usageKeyNewHtml;
    const createUrl = getCreateLibraryBlockUrl(libraryId);
    const updateBlockUrl = getXBlockFieldsApiUrl(usageKey);
    const linkUrl = getLibraryContainerChildrenApiUrl(unitId);

    axiosMock.onPost(createUrl).reply(200, {
      id: usageKey,
    });
    axiosMock.onPost(updateBlockUrl).reply(200, mockXBlockFields.dataHtml);
    axiosMock.onPost(linkUrl).reply(400);

    renderWithContainer(unitId);

    const textButton = screen.getByRole('button', { name: /text/i });
    fireEvent.click(textButton);

    const saveButton = screen.getByLabelText('Save changes and return to learning context');
    fireEvent.click(saveButton);

    await waitFor(() => expect(axiosMock.history.post.length).toEqual(3));
    expect(axiosMock.history.post[0].url).toEqual(createUrl);
    expect(axiosMock.history.post[1].url).toEqual(updateBlockUrl);
    expect(axiosMock.history.post[2].url).toEqual(linkUrl);

    expect(mockShowToast).toHaveBeenCalledWith('There was an error linking the content to this container.');
  });

  it('should only show subsection buttons when inside a section', async () => {
    mockClipboardEmpty.applyMock();
    const sectionId = 'lct:orf1:lib1:section:test-1';
    renderWithContainer(sectionId, 'section');

    expect(await screen.findByRole('button', { name: /existing subsection/i })).toBeInTheDocument();

    // Button is labeled "New Subsection" , not "Subsection"
    expect(await screen.findByRole('button', { name: /new subsection/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Subsection' })).not.toBeInTheDocument();

    expect(screen.queryByRole('button', { name: 'Collection' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Unit' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Section' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Text' })).not.toBeInTheDocument();
  });

  it('should only show unit buttons when inside a subsection', async () => {
    mockClipboardEmpty.applyMock();
    const subsectionId = 'lct:orf1:lib1:subsection:test-1';
    renderWithContainer(subsectionId, 'subsection');

    expect(await screen.findByRole('button', { name: /existing unit/i })).toBeInTheDocument();
    // Button is labeled "New Unit" in this context, not just "Unit"
    expect(await screen.findByRole('button', { name: /new unit/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Unit' })).not.toBeInTheDocument();

    expect(screen.queryByRole('button', { name: 'Collection' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Subsection' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Section' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Text' })).not.toBeInTheDocument();
  });
});
