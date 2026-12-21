import React from 'react';
import { getSiteConfig } from '@openedx/frontend-base';
import {
  fireEvent,
  initializeMocks,
  screen,
  waitFor,
} from '@src/testUtils';
import { editorRender } from '@src/editors/editorTestRender';
import { PendingImagesProvider, usePendingImages } from '../PendingImagesContext';
import SelectImageModal from '.';

const studio = getSiteConfig().cmsBaseUrl;
const courseId = 'course-v1:Org+COURSE+RUN';
const blockId = 'block-v1:Org+COURSE+RUN+type@html+block@b1';
const assetsUrl = `${studio}/assets/${courseId}/`;

const image = (n: number) => ({
  id: `asset-${n}`,
  displayName: `image-${n}.png`,
  url: `/image-${n}.png`,
  externalUrl: `http://x/image-${n}.png`,
  portableUrl: `/static/image-${n}.png`,
  thumbnail: `/image-${n}.png`,
  locked: false,
});

/** Lists the images picked while creating a block, so tests can see them. */
const PendingImageNames = () => (
  <ul aria-label="pending images">
    {Object.keys(usePendingImages().pendingImages).map((name) => <li key={name}>{name}</li>)}
  </ul>
);

const renderModal = (
  { images = [image(1)], options = {} }: {
    images?: ReturnType<typeof image>[];
    options?: Parameters<typeof editorRender>[1];
  } = {},
) => {
  const setSelection = jest.fn();
  editorRender(
    <PendingImagesProvider>
      <SelectImageModal
        isOpen
        close={jest.fn()}
        setSelection={setSelection}
        clearSelection={jest.fn()}
        images={{ current: images }}
      />
      <PendingImageNames />
    </PendingImagesProvider>,
    { learningContextId: courseId, blockId, ...options },
  );
  return { setSelection };
};

const fileInput = () => document.querySelector('input[type="file"]') as HTMLInputElement;
const pickFile = (file: File) => fireEvent.change(fileInput(), { target: { files: [file] } });

describe('SelectImageModal', () => {
  let axiosMock;

  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  it('shows the images it is given', () => {
    axiosMock.onGet(assetsUrl).reply(200, { assets: [], totalCount: 1 });
    renderModal();
    expect(screen.getByText('image-1.png')).toBeInTheDocument();
  });

  it('loads the next page of images from the server', async () => {
    axiosMock.onGet(assetsUrl).reply((config) => [200, {
      assets: config.params.page === 0 ? [{ ...image(1), date_added: 'Jan 01, 2024 at 10:00 UTC' }] : [],
      totalCount: 2,
    }]);
    renderModal();
    const loadMore = await screen.findByRole('button', { name: 'Load more' });
    await waitFor(() => expect(loadMore).toBeEnabled());

    fireEvent.click(loadMore);

    await waitFor(() => expect(axiosMock.history.get.map((request) => request.params.page)).toEqual([0, 1]));
  });

  it('says so when the images cannot be fetched', async () => {
    axiosMock.onGet(assetsUrl).reply(500);
    renderModal();
    expect(await screen.findByText('Failed to obtain images. Please try again.')).toBeInTheDocument();
  });

  it('uploads a picked file and selects the uploaded image', async () => {
    axiosMock.onGet(assetsUrl).reply(200, { assets: [], totalCount: 1 });
    axiosMock.onPost(assetsUrl).reply(200, {
      asset: { id: 'asset-new', display_name: 'new.png', portable_url: '/static/new.png' },
    });
    const { setSelection } = renderModal();

    pickFile(new File(['x'], 'new.png', { type: 'image/png' }));

    await waitFor(() =>
      expect(setSelection).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'asset-new', displayName: 'new.png', portableUrl: '/static/new.png' }),
      )
    );
  });

  it('says so when the upload fails', async () => {
    axiosMock.onGet(assetsUrl).reply(200, { assets: [], totalCount: 1 });
    axiosMock.onPost(assetsUrl).reply(500);
    const { setSelection } = renderModal();

    pickFile(new File(['x'], 'new.png', { type: 'image/png' }));

    expect(await screen.findByText('Failed to upload image. Please try again.')).toBeInTheDocument();
    expect(setSelection).not.toHaveBeenCalled();
  });

  it('refuses a file over 10 MB without uploading it', async () => {
    axiosMock.onGet(assetsUrl).reply(200, { assets: [], totalCount: 1 });
    renderModal();
    const bigFile = new File(['x'], 'big.png', { type: 'image/png' });
    Object.defineProperty(bigFile, 'size', { value: 20000000 });

    pickFile(bigFile);

    expect(await screen.findByText('Images must be 10 MB or less. Please resize image and try again.'))
      .toBeInTheDocument();
    expect(axiosMock.history.post).toHaveLength(0);
  });

  describe('while creating a block', () => {
    let createObjectURL;

    beforeEach(() => {
      createObjectURL = URL.createObjectURL;
      URL.createObjectURL = jest.fn(() => 'blob:temporary');
    });

    afterEach(() => {
      URL.createObjectURL = createObjectURL;
    });

    it('keeps a picked file to upload on save, and selects it as it is', () => {
      const { setSelection } = renderModal({
        images: [],
        options: { learningContextId: 'lib:Org:lib1', blockId: '', blockType: 'html' },
      });
      const file = new File(['x'], 'new.png', { type: 'image/png' });

      pickFile(file);

      expect(setSelection).toHaveBeenCalledTimes(1);
      const [selected] = setSelection.mock.calls[0];
      expect(selected).toMatchObject({ id: 'new.png', displayName: 'new.png', externalUrl: 'blob:temporary' });
      expect(selected.file).toBe(file);
      expect(screen.getByRole('list', { name: 'pending images', hidden: true })).toHaveTextContent('new.png');
      expect(axiosMock.history.post).toHaveLength(0);
      expect(axiosMock.history.put).toHaveLength(0);
    });
  });
});
