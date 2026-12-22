import React from 'react';
import { getSiteConfig } from '@openedx/frontend-base';
import { screen, initializeMocks, waitFor } from '@src/testUtils';
import { editorRender } from '@src/editors/editorTestRender';
import TextEditor from '.';

jest.mock('@src/editors/sharedComponents/TinyMceWidget', () => 'TinyMceWidget');

jest.mock('@src/editors/containers/EditorContainer', () => 'EditorContainer');

const studio = getSiteConfig().cmsBaseUrl;
const courseId = 'course+org+run';
const blockId = 'block-v1:org+run+type@html+block@b1';
const blockUrl = `${studio}/xblock/${blockId}`;

const renderEditor = (options: Parameters<typeof editorRender>[1] = {}) =>
  editorRender(<TextEditor onCancel={jest.fn()} onSave={jest.fn()} />, {
    learningContextId: courseId,
    blockId,
    blockType: 'html',
    ...options,
  });

const tinyMce = (container: HTMLElement) => container.querySelector('tinymcewidget');

describe('TextEditor', () => {
  let axiosMock;

  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
    axiosMock.onGet(`${studio}/assets/${courseId}/`).reply(200, { assets: [], totalCount: 0 });
  });

  const replyWithBlock = (fields: Record<string, any>) => {
    axiosMock.onGet(blockUrl).reply(200, { display_name: 'Text', metadata: {}, ...fields });
  };

  test('renders the block content in the editor', async () => {
    replyWithBlock({ data: 'eDiTablE Text' });
    const { container } = renderEditor();
    await waitFor(() => expect(tinyMce(container)).toBeInTheDocument());
    expect(tinyMce(container)?.getAttribute('editorcontenthtml')).toBe('eDiTablE Text');
  });

  test('renders static images with relative paths', async () => {
    replyWithBlock({ data: 'eDiTablE Text with <img src="/static/img.jpg" />' });
    const { container } = renderEditor();
    await waitFor(() => expect(tinyMce(container)).toBeInTheDocument());
    expect(tinyMce(container)?.getAttribute('editorcontenthtml')).toBe(
      'eDiTablE Text with <img src="/asset+org+run+type@asset+block@img.jpg" />',
    );
  });

  test('shows a spinner until the block has loaded', async () => {
    axiosMock.onGet(blockUrl).reply(() => new Promise(() => {}));
    const { container } = renderEditor();
    expect(container.querySelector('.pgn__spinner')).toBeInTheDocument();
    expect(tinyMce(container)).not.toBeInTheDocument();
  });

  test('uses the raw editor when the block asks for it', async () => {
    replyWithBlock({ data: '<p>raw</p>', metadata: { editor: 'raw' } });
    renderEditor();
    expect(await screen.findByText('You are using the raw html editor.')).toBeInTheDocument();
  });

  test('shows a message when the block fails to load', async () => {
    axiosMock.onGet(blockUrl).reply(500);
    renderEditor();
    expect(await screen.findByText('Error: Could Not Load Text Content')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  test('opens an empty editor at once when creating a block', () => {
    const { container } = renderEditor({ learningContextId: 'lib:Org:lib1', blockId: '' });
    expect(tinyMce(container)).toBeInTheDocument();
    expect(tinyMce(container)?.getAttribute('editorcontenthtml')).toBe('');
    expect(axiosMock.history.get).toHaveLength(0);
  });

  test('serves library block assets from the block', async () => {
    const libraryBlockId = 'lb:Org:lib1:html:b1';
    axiosMock.onGet(`${studio}/api/xblock/v2/xblocks/${libraryBlockId}/fields/`)
      .reply(200, { display_name: 'Text', data: 'x', metadata: {} });
    const { container } = renderEditor({ learningContextId: 'lib:Org:lib1', blockId: libraryBlockId });
    await waitFor(() => expect(tinyMce(container)).toBeInTheDocument());
    expect(tinyMce(container)?.getAttribute('staticrooturl')).toMatch(
      new RegExp(`/library_assets/blocks/${libraryBlockId}/$`),
    );
  });
});
