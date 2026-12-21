/**
 * Test the whole workflow of adding content, editing it, saving it
 */
import { snakeCaseObject } from '@openedx/frontend-base';
import {
  fireEvent,
  waitFor,
  screen,
  initializeMocks,
} from '@src/testUtils';
import studioHomeMock from '@src/studio-home/__mocks__/studioHomeMock';
import mockResult from '../__mocks__/library-search.json';
import editorCmsApi from '@src/editors/data/services/cms/api';
import * as textEditorHooks from '@src/widgets/TextEditor/editor/hooks';
import {
  mockContentLibrary,
  mockCreateLibraryBlock,
  mockXBlockFields,
} from '../data/api.mocks';
import { mockClipboardEmpty } from '@src/generic/data/api.mock';
import { mockContentSearchConfig, mockSearchResult } from '@src/search-manager/data/api.mock';
import { getStudioHomeApiUrl } from '@src/studio-home/data/api';
import { renderLibraryRoutes } from '../testUtils';
import { addXBlockEditorApps } from '@src/slots/XBlockEditorSlot/testUtils';
// The editor apps load these editors lazily. Import them up front.
import '@src/widgets/TextEditor/editor';
import '@src/widgets/ProblemEditor/editor';
import '@src/widgets/VideoEditor/editor';

mockContentSearchConfig.applyMock();
mockClipboardEmpty.applyMock();
mockContentLibrary.applyMock();
mockCreateLibraryBlock.applyMock();
mockSearchResult(mockResult);
// Mocking the redux APIs in the src/editors/ folder is a bit more involved:
jest.spyOn(editorCmsApi as any, 'fetchBlockById').mockImplementation(
  async (args: { blockId: string; }) => (
    { status: 200, data: snakeCaseObject(await mockXBlockFields(args.blockId)) }
  ),
);
jest.spyOn(textEditorHooks, 'getContent').mockImplementation(() => () => '<p>Edited HTML content</p>');
const saveSpy = jest.spyOn(editorCmsApi as any, 'saveBlock');

const { libraryId } = mockContentLibrary;
// Render the library pages as the app's routes do, at this URL:
const renderComponentsTab = () => renderLibraryRoutes(`/library/${libraryId}/components`);

describe('AddContentWorkflow test', () => {
  beforeEach(async () => {
    const { axiosMock } = initializeMocks();
    addXBlockEditorApps();
    axiosMock.onGet(getStudioHomeApiUrl()).reply(200, studioHomeMock);
  });

  it('can create an HTML component', async () => {
    renderComponentsTab();

    // Click "New [Component]"
    const newComponentButton = await screen.findByRole('button', { name: /New/ });
    fireEvent.click(newComponentButton);

    // Click "Text" to open the editor in creation mode
    fireEvent.click(await screen.findByRole('button', { name: /Text/ }));
    expect(await screen.findByRole('heading', { name: /Text/ })).toBeInTheDocument();

    // Edit the title
    fireEvent.click(screen.getByRole('button', { name: /Edit Title/ }));
    const titleInput = screen.getByPlaceholderText('Title');
    fireEvent.change(titleInput, { target: { value: 'A customized title' } });
    fireEvent.blur(titleInput);
    await waitFor(() => expect(screen.queryByRole('heading', { name: /Text/ })).not.toBeInTheDocument());
    expect(screen.getByRole('heading', { name: /A customized title/ })).toBeInTheDocument();
    // Note that TinyMCE doesn't really load properly in our test environment
    // so we can't really edit the text, but we have getContent() mocked to simulate
    // using TinyMCE to enter some new HTML.

    // Mock the save() REST API method:
    saveSpy.mockReset().mockImplementationOnce(async () => ({
      status: 200,
      data: { id: mockXBlockFields.usageKeyNewHtml },
    }));

    // Click Save should create the component and then save the content
    const saveButton = screen.getByLabelText('Save changes and return to learning context');
    fireEvent.click(saveButton);
    await waitFor(() => {
      expect(saveSpy).toHaveBeenCalledTimes(1);
    });
  });

  it('can create a Problem component', async () => {
    renderComponentsTab();

    // Click "New [Component]"
    const newComponentButton = await screen.findByRole('button', { name: /New/ });
    fireEvent.click(newComponentButton);

    // Click "Problem" to create a capa problem component in the editor
    fireEvent.click(await screen.findByRole('button', { name: /Problem/ }));
    expect(await screen.findByRole('heading', { name: /Select problem type/ })).toBeInTheDocument();

    // Select the type: Numerical Input
    fireEvent.click(await screen.findByRole('button', { name: 'Numerical input' }));
    fireEvent.click(screen.getByRole('button', { name: 'Select' }));

    expect(await screen.findByRole('heading', { name: /Numerical input/ })).toBeInTheDocument();

    // Enter an answer value:
    const inputA = await screen.findByPlaceholderText('Enter an answer');
    fireEvent.change(inputA, { target: { value: '123456' } });

    // Mock the save() REST API method:
    saveSpy.mockReset().mockImplementationOnce(async () => ({
      status: 200,
      data: { id: mockXBlockFields.usageKeyNewProblem },
    }));

    // Click Save should create the component and then save the content
    const saveButton = screen.getByLabelText('Save changes and return to learning context');
    fireEvent.click(saveButton);
    await waitFor(() => {
      expect(saveSpy).toHaveBeenCalledTimes(1);
    });
  });

  it('can create a Video component', async () => {
    renderComponentsTab();

    // Click "New [Component]"
    const newComponentButton = await screen.findByRole('button', { name: /New/ });
    fireEvent.click(newComponentButton);

    // Click "Video" to create a video component
    fireEvent.click(await screen.findByRole('button', { name: /Video/ }));

    // Then the editor should open
    expect(await screen.findByRole('heading', { name: /Video/ })).toBeInTheDocument();

    // Enter the video URL
    const urlInput = await screen.findByRole('textbox', { name: 'Video URL' });
    fireEvent.click(urlInput);
    fireEvent.change(urlInput, { target: { value: 'https://www.youtube.com/watch?v=9KIIlWS4mkg' } });

    // Mock the save() REST API method:
    saveSpy.mockReset().mockImplementationOnce(async () => ({
      status: 200,
      data: { id: mockXBlockFields.usageKeyNewVideo },
    }));

    // Click Save should create the component and then save the content
    const saveButton = screen.getByLabelText('Save changes and return to learning context');
    fireEvent.click(saveButton);
    await waitFor(() => {
      expect(saveSpy).toHaveBeenCalledTimes(1);
    });
  });
});
