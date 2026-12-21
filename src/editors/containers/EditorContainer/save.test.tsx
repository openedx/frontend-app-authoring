import React from 'react';
import userEvent from '@testing-library/user-event';
import { sendTrackEvent, getSiteConfig } from '@openedx/frontend-base';
import {
  act,
  fireEvent,
  initializeMocks,
  screen,
  waitFor,
  within,
} from '@src/testUtils';
import { editorRender } from '@src/editors/editorTestRender';
import {
  makePendingImage,
  PendingImagesProvider,
  usePendingImages,
} from '@src/editors/sharedComponents/ImageUploadModal/PendingImagesContext';

import EditorContainer from '.';

jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  sendTrackEvent: jest.fn(),
}));

const studio = getSiteConfig().cmsBaseUrl;
const courseId = 'course-v1:Org+COURSE+RUN';
const blockId = 'block-v1:Org+COURSE+RUN+type@html+block@b1';
const blockUrl = `${studio}/xblock/${blockId}`;
const ancestorsUrl = `${blockUrl}?fields=ancestorInfo`;

const saveEvents = () =>
  jest.mocked(sendTrackEvent).mock.calls.filter(([name]) => name === 'edx.ui.authoring.editor.save');

type ContainerProps = Partial<React.ComponentProps<typeof EditorContainer>>;

const renderContainer = (
  props: ContainerProps = {},
  options: Parameters<typeof editorRender>[1] = {},
  body: React.ReactNode = <div>editor body</div>,
) =>
  editorRender(
    <PendingImagesProvider>
      <EditorContainer getContent={() => '<p>Hello</p>'} isDirty={() => true} onClose={null} {...props}>
        {body}
      </EditorContainer>
    </PendingImagesProvider>,
    {
      learningContextId: courseId,
      blockId,
      blockType: 'html',
      ...options,
    },
  );

const saveButton = () => screen.getByRole('button', { name: /save changes/i });

describe('EditorContainer built-in save', () => {
  let axiosMock;

  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
    jest.mocked(sendTrackEvent).mockClear();
    axiosMock.onGet(blockUrl).reply(200, { display_name: 'Saved title', data: '<p>old</p>', metadata: {} });
    axiosMock.onGet(ancestorsUrl).reply(200, { ancestors: [{ id: 'unit-1' }] });
  });

  const waitForSaveEnabled = async () => {
    await waitFor(() => expect(saveButton()).toBeEnabled());
  };

  it('saves the content and title, then hands the response to returnFunction', async () => {
    axiosMock.onPost(blockUrl).reply(200, { id: blockId });
    const afterSave = jest.fn();
    renderContainer({ returnFunction: () => afterSave });
    await waitForSaveEnabled();

    fireEvent.click(saveButton());

    await waitFor(() => expect(afterSave).toHaveBeenCalledWith({ id: blockId }));
    expect(JSON.parse(axiosMock.history.post[0].data)).toMatchObject({
      data: '<p>Hello</p>',
      metadata: { display_name: 'Saved title' },
    });
    expect(saveEvents()).toEqual([[
      'edx.ui.authoring.editor.save',
      { blockId, blockType: 'html', learningContextId: courseId },
    ]]);
  });

  it('goes back to the unit when there is no returnFunction', async () => {
    axiosMock.onPost(blockUrl).reply(200, {});
    // `navigateTo` leaves the page through `window.location.assign`, which jsdom does not implement.
    const originalLocation = window.location;
    const assign = jest.fn();
    const { href, origin, pathname, search, hash } = originalLocation;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { href, origin, pathname, search, hash, assign },
    });
    try {
      renderContainer();
      await waitForSaveEnabled();

      fireEvent.click(saveButton());

      await waitFor(() => expect(assign).toHaveBeenCalledWith(`${studio}/container/unit-1#${blockId}`));
    } finally {
      Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
    }
  });

  it('sends nothing when validateEntry fails', async () => {
    const validateEntry = jest.fn(() => false);
    renderContainer({ validateEntry });
    await waitForSaveEnabled();

    fireEvent.click(saveButton());

    expect(validateEntry).toHaveBeenCalledTimes(1);
    expect(axiosMock.history.post).toHaveLength(0);
  });

  it('sends nothing when there is no content', async () => {
    renderContainer({ getContent: () => null });
    await waitForSaveEnabled();

    fireEvent.click(saveButton());

    expect(axiosMock.history.post).toHaveLength(0);
  });

  it('shows a message when the save fails, until it is dismissed', async () => {
    axiosMock.onPost(blockUrl).reply(500);
    const afterSave = jest.fn();
    renderContainer({ returnFunction: () => afterSave });
    await waitForSaveEnabled();

    fireEvent.click(saveButton());

    const toast = await screen.findByRole('alert', { hidden: true });
    expect(toast).toHaveTextContent(/Content save failed/);
    expect(afterSave).not.toHaveBeenCalled();

    fireEvent.click(within(toast).getByRole('button', { name: /close/i, hidden: true }));
    await waitFor(() => expect(screen.queryByText(/Content save failed/)).not.toBeInTheDocument());
  });

  // Safari, and Firefox on macOS, leave focus in the title field when Save is
  // clicked. Save blurs it, which commits the title, and must then save that title.
  it('saves a title still being edited when Save is clicked', async () => {
    const user = userEvent.setup();
    axiosMock.onPost(blockUrl).reply(200, {});
    renderContainer({ returnFunction: () => jest.fn() });
    await waitForSaveEnabled();

    await user.click(await screen.findByRole('button', { name: 'Edit Title' }));
    const field = screen.getByRole('textbox');
    await user.clear(field);
    await user.type(field, 'Retitled');
    expect(field).toHaveFocus();

    fireEvent.click(saveButton());

    await waitFor(() => expect(axiosMock.history.post).toHaveLength(1));
    expect(JSON.parse(axiosMock.history.post[0].data).metadata.display_name).toEqual('Retitled');
  });
});

describe('EditorContainer creating a library block', () => {
  const libraryId = 'lib:Org:lib1';
  const newBlockId = 'lb:Org:lib1:html:new-block';
  const createUrl = `${getSiteConfig().cmsBaseUrl}/api/libraries/v2/${libraryId}/blocks/`;
  const saveUrl = `${studio}/api/xblock/v2/xblocks/${newBlockId}/fields/`;
  const createOptions = { learningContextId: libraryId, blockId: '', blockType: 'html' };
  let axiosMock;
  let createObjectURL;

  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
    createObjectURL = URL.createObjectURL;
    URL.createObjectURL = jest.fn(() => 'blob:temporary');
  });

  afterEach(() => {
    URL.createObjectURL = createObjectURL;
  });

  it('creates the block, then saves the content to it', async () => {
    axiosMock.onPost(createUrl).reply(200, { id: newBlockId, block_type: 'html' });
    axiosMock.onPost(saveUrl).reply(200, { id: newBlockId });
    const afterSave = jest.fn();
    renderContainer({ returnFunction: () => afterSave }, createOptions);

    fireEvent.click(saveButton());

    await waitFor(() => expect(afterSave).toHaveBeenCalledWith({ id: newBlockId }));
    expect(JSON.parse(axiosMock.history.post[0].data)).toMatchObject({ block_type: 'html' });
    expect(JSON.parse(axiosMock.history.post[1].data)).toMatchObject({ data: '<p>Hello</p>', id: newBlockId });
  });

  it('does not validate the entry first, as the create path never did', async () => {
    axiosMock.onPost(createUrl).reply(200, { id: newBlockId });
    axiosMock.onPost(saveUrl).reply(200, {});
    const validateEntry = jest.fn(() => false);
    renderContainer({ validateEntry, returnFunction: () => jest.fn() }, createOptions);

    fireEvent.click(saveButton());

    await waitFor(() => expect(axiosMock.history.post).toHaveLength(2));
    expect(validateEntry).not.toHaveBeenCalled();
  });

  it('uploads the images picked meanwhile to the new block, and saves their uploaded paths', async () => {
    const file = new File(['png-bytes'], 'pic.png', { type: 'image/png' });
    const temporaryLink = `data:image/png;base64,${btoa('png-bytes')}`;
    const uploadUrl = `${getSiteConfig().cmsBaseUrl}/api/libraries/v2/blocks/${newBlockId}/assets/static/pic.png`;
    axiosMock.onPost(createUrl).reply(200, { id: newBlockId });
    axiosMock.onPut(uploadUrl).reply(200, { path: 'static/pic.png', url: 'http://x/static/pic.png', size: 9 });
    axiosMock.onPost(saveUrl).reply(200, {});
    const PickImage = () => {
      const { addPendingImage } = usePendingImages();
      return <button type="button" onClick={() => addPendingImage(makePendingImage(file))}>pick image</button>;
    };
    renderContainer(
      { getContent: () => `<img src="${temporaryLink}">`, returnFunction: () => jest.fn() },
      createOptions,
      <PickImage />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'pick image' }));
    fireEvent.click(saveButton());

    await waitFor(() => expect(axiosMock.history.post).toHaveLength(2));
    expect(axiosMock.history.put[0].url).toEqual(uploadUrl);
    expect(JSON.parse(axiosMock.history.post[1].data).data).toEqual('<img src="/static/pic.png">');
  });

  const createRequests = () => axiosMock.history.post.filter((request) => request.url === createUrl);

  it('saves to the block it already created when Save is clicked again after the save failed', async () => {
    axiosMock.onPost(createUrl).reply(200, { id: newBlockId, block_type: 'html' });
    axiosMock.onPost(saveUrl).replyOnce(500);
    axiosMock.onPost(saveUrl).reply(200, { id: newBlockId });
    const afterSave = jest.fn();
    renderContainer({ returnFunction: () => afterSave }, createOptions);

    fireEvent.click(saveButton());
    expect(await screen.findByText(/Content save failed/)).toBeInTheDocument();
    await waitFor(() => expect(saveButton()).toBeEnabled());

    fireEvent.click(saveButton());

    await waitFor(() => expect(afterSave).toHaveBeenCalledWith({ id: newBlockId }));
    expect(createRequests()).toHaveLength(1);
    expect(axiosMock.history.post.filter((request) => request.url === saveUrl)).toHaveLength(2);
  });

  it('uploads the images again to the block it already created when Save is clicked after the upload failed', async () => {
    const file = new File(['png-bytes'], 'pic.png', { type: 'image/png' });
    const uploadUrl = `${getSiteConfig().cmsBaseUrl}/api/libraries/v2/blocks/${newBlockId}/assets/static/pic.png`;
    axiosMock.onPost(createUrl).reply(200, { id: newBlockId });
    axiosMock.onPut(uploadUrl).replyOnce(500);
    axiosMock.onPut(uploadUrl).reply(200, { path: 'static/pic.png', url: 'http://x/static/pic.png', size: 9 });
    axiosMock.onPost(saveUrl).reply(200, {});
    const afterSave = jest.fn();
    const PickImage = () => {
      const { addPendingImage } = usePendingImages();
      return <button type="button" onClick={() => addPendingImage(makePendingImage(file))}>pick image</button>;
    };
    renderContainer({ returnFunction: () => afterSave }, createOptions, <PickImage />);
    fireEvent.click(screen.getByRole('button', { name: 'pick image' }));

    fireEvent.click(saveButton());
    expect(await screen.findByText(/Content save failed/)).toBeInTheDocument();
    await waitFor(() => expect(saveButton()).toBeEnabled());

    fireEvent.click(saveButton());

    await waitFor(() => expect(afterSave).toHaveBeenCalled());
    expect(createRequests()).toHaveLength(1);
    expect(axiosMock.history.put).toHaveLength(2);
  });

  it('ignores more clicks, and disables Save, while the block is being created and saved', async () => {
    let finishCreate: (value: [number, object]) => void = () => {};
    axiosMock.onPost(createUrl).reply(() =>
      new Promise((resolve) => {
        finishCreate = resolve;
      })
    );
    axiosMock.onPost(saveUrl).reply(200, { id: newBlockId });
    const afterSave = jest.fn();
    renderContainer({ returnFunction: () => afterSave }, createOptions);

    const button = saveButton();
    // A double click: both clicks land before React renders again.
    act(() => {
      button.click();
      button.click();
    });
    expect(button).toBeDisabled();
    await waitFor(() => expect(createRequests()).toHaveLength(1));

    finishCreate([200, { id: newBlockId }]);

    await waitFor(() => expect(afterSave).toHaveBeenCalledTimes(1));
    expect(createRequests()).toHaveLength(1);
  });

  it('shows the server\'s reason when the block cannot be created', async () => {
    axiosMock.onPost(createUrl).reply(400, ['Library is full']);
    const afterSave = jest.fn();
    renderContainer({ returnFunction: () => afterSave }, createOptions);

    fireEvent.click(saveButton());

    expect(await screen.findByText(/There was an error creating the content.*Library is full/)).toBeInTheDocument();
    expect(axiosMock.history.post).toHaveLength(1);
    expect(afterSave).not.toHaveBeenCalled();
  });
});
