import { act, renderHook } from '@testing-library/react';
import type MockAdapter from 'axios-mock-adapter';

import { initializeMocks, makeWrapper } from '@src/testUtils';
import { IframeContext } from '@src/generic/hooks/context/iFrameContext';

import { CourseUnitProvider, STATIC_FILE_NOTICES_STORAGE_KEY, useCourseUnitContext } from './CourseUnitContext';
import { clipboardMockResponse, courseSectionVerticalMock } from './__mocks__';
import { messageTypes } from './constants';
import { getCourseSectionVerticalApiUrl, postXBlockBaseApiUrl } from './data/api';
import { useHandleCreateNewCourseXBlock } from './hooks';

const blockId = courseSectionVerticalMock.xblock_info.id;
const sequenceId = courseSectionVerticalMock.xblock_info.ancestor_info.ancestors[0].id;

let axiosMock: MockAdapter;
const sendMessageToIframe = jest.fn();

const wrapper = makeWrapper({
  extraWrapper: ({ children }) => (
    <IframeContext.Provider value={{ iframeRef: { current: null }, setIframeRef: jest.fn(), sendMessageToIframe }}>
      <CourseUnitProvider blockId={blockId}>{children}</CourseUnitProvider>
    </IframeContext.Provider>
  ),
});

const renderCreateHook = () =>
  renderHook(() => ({
    createXBlock: useHandleCreateNewCourseXBlock({ blockId }),
    context: useCourseUnitContext(),
  }), { wrapper });

describe('useHandleCreateNewCourseXBlock', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
    localStorage.clear();
    axiosMock.onGet(getCourseSectionVerticalApiUrl(blockId)).reply(200, courseSectionVerticalMock);
  });

  it('adds a pasted component to the iframe and shows its file notices', async () => {
    axiosMock.onPost(postXBlockBaseApiUrl()).reply(200, clipboardMockResponse);
    const { result } = renderCreateHook();

    await act(() => result.current.createXBlock({ parentLocator: blockId, stagedContent: 'clipboard' }));

    expect(JSON.parse(axiosMock.history.post[0].data)).toMatchObject({
      parent_locator: blockId,
      staged_content: 'clipboard',
    });
    expect(sendMessageToIframe).toHaveBeenCalledWith(messageTypes.addXBlock, { data: clipboardMockResponse });
    expect(result.current.context.staticFileNotices).toEqual(clipboardMockResponse.staticFileNotices);
    // The component stays on this page, so the notices don't have to wait for another one
    expect(localStorage.getItem(STATIC_FILE_NOTICES_STORAGE_KEY)).toBeNull();
  });

  it('keeps the file notices of a pasted unit for the page of the new unit', async () => {
    axiosMock.onPost(postXBlockBaseApiUrl()).reply(200, clipboardMockResponse);
    const callback = jest.fn();
    const { result } = renderCreateHook();

    await act(() => result.current.createXBlock({ parentLocator: sequenceId, stagedContent: 'clipboard' }, callback));

    expect(callback).toHaveBeenCalledWith(clipboardMockResponse);
    expect(sendMessageToIframe).not.toHaveBeenCalled();
    expect(JSON.parse(localStorage.getItem(STATIC_FILE_NOTICES_STORAGE_KEY)!)).toEqual(
      clipboardMockResponse.staticFileNotices,
    );
  });

  it('shows the error alert when Studio fails to create the block', async () => {
    axiosMock.onPost(postXBlockBaseApiUrl()).reply(400, { error: 'Not allowed here' });
    const callback = jest.fn();
    const { result } = renderCreateHook();

    await act(() => result.current.createXBlock({ parentLocator: blockId, category: 'html' }, callback));

    expect(callback).not.toHaveBeenCalled();
    expect(result.current.context.isSavingFailed).toBe(true);
    expect(result.current.context.savingErrorMessage).toEqual('Not allowed here');
  });
});
