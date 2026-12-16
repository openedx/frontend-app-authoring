import React from 'react';
import { getSiteConfig } from '@openedx/frontend-base';
import { act, renderHook, waitFor } from '@testing-library/react';
import { initializeMocks } from '@src/testUtils';
import { makeEditorWrapper } from '@src/editors/editorTestRender';
import { makePendingImage, PendingImagesProvider, usePendingImages } from './PendingImagesContext';
import { usePickableImages } from './usePickableImages';

const studio = getSiteConfig().cmsBaseUrl;
const courseId = 'course-v1:Org+COURSE+RUN';

const makeWrapper = (options: Parameters<typeof makeEditorWrapper>[0]) => {
  const EditorWrapper = makeEditorWrapper({ ...options });
  return ({ children }: { children: React.ReactNode; }) => (
    <EditorWrapper>
      <PendingImagesProvider>{children}</PendingImagesProvider>
    </EditorWrapper>
  );
};

const useImagesAndPicker = () => ({ images: usePickableImages(), ...usePendingImages() });

describe('usePickableImages', () => {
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

  it('is the course images, keyed by id, and stays the same object between renders', async () => {
    axiosMock.onGet(`${studio}/assets/${courseId}/`).reply(200, {
      assets: [{
        id: 'asset-1',
        display_name: 'one.png',
        url: '/one.png',
        external_url: 'http://x/one.png',
        portable_url: '/static/one.png',
        thumbnail: '/one.png',
        locked: false,
        date_added: 'Jan 01, 2024 at 10:00 UTC',
      }],
      totalCount: 1,
    });
    const { result, rerender } = renderHook(() => usePickableImages(), {
      wrapper: makeWrapper({ learningContextId: courseId }),
    });
    expect(result.current).toEqual({});

    await waitFor(() => expect(Object.keys(result.current)).toEqual(['asset-1']));
    expect(result.current['asset-1']).toMatchObject({ displayName: 'one.png' });
    const loaded = result.current;
    rerender();
    expect(result.current).toBe(loaded);
  });

  it('includes the images picked while creating a block', () => {
    const { result } = renderHook(() => useImagesAndPicker(), {
      wrapper: makeWrapper({ learningContextId: 'lib:Org:lib1', blockId: '' }),
    });
    const file = new File(['x'], 'picked.png', { type: 'image/png' });
    act(() => {
      result.current.addPendingImage(makePendingImage(file));
    });
    expect(result.current.images['picked.png'].displayName).toEqual('picked.png');
    expect(result.current.images['picked.png'].file).toBe(file);
  });
});
