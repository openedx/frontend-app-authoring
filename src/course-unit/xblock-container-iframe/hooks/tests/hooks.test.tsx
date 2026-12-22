import React from 'react';
import { act, renderHook } from '@testing-library/react';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import { initializeMockApp, IntlProvider, WidgetOperationTypes } from '@openedx/frontend-base';
import { mockWaffleFlags } from '@src/data/apiHooks.mock';
import { addSlotOperations, makeTestUser } from '@src/testUtils';
import { xblockEditorSlotId } from '@src/slots/XBlockEditorSlot/slotId';
import { textEditorWidgetId } from '@src/widgets/TextEditor';

import { messageTypes } from '../../../constants';
import { useMessageHandlers } from '..';
import { addXBlockEditorApps } from '@src/slots/XBlockEditorSlot/testUtils';

jest.useFakeTimers();

jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  logError: jest.fn(),
}));

describe('useMessageHandlers', () => {
  let handlers;
  let result;
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  const wrapper = ({ children }) => (
    <IntlProvider locale="en">
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </IntlProvider>
  );

  beforeEach(() => {
    handlers = {
      courseId: 'course-v1:Test+101+2025',
      navigate: jest.fn(),
      reportSavingError: jest.fn(),
      setIframeOffset: jest.fn(),
      handleDeleteXBlock: jest.fn(),
      handleUnlinkXBlock: jest.fn(),
      handleDuplicateXBlock: jest.fn(),
      handleScrollToXBlock: jest.fn(),
      handleManageXBlockAccess: jest.fn(),
      handleShowLegacyEditXBlockModal: jest.fn(),
      handleEditXBlock: jest.fn(),
      handleCloseLegacyEditorXBlockModal: jest.fn(),
      handleSaveEditedXBlockData: jest.fn(),
      handleFinishXBlockDragging: jest.fn(),
    };

    initializeMockApp({
      authenticatedUser: makeTestUser(),
    });

    mockWaffleFlags();
    addXBlockEditorApps();

    ({ result } = renderHook(() => useMessageHandlers(handlers), { wrapper }));
  });

  it('calls handleScrollToXBlock after debounce delay', () => {
    act(() => {
      result.current[messageTypes.scrollToXBlock]({ scrollOffset: 200 });
    });

    jest.advanceTimersByTime(3000);

    expect(handlers.handleScrollToXBlock).toHaveBeenCalledTimes(1);
    expect(handlers.handleScrollToXBlock).toHaveBeenCalledWith(200);
  });

  it.each([
    [messageTypes.studioAjaxError, { error: { message: 'Failed' } }, 'reportSavingError', { message: 'Failed' }],
    [messageTypes.editXBlock, { id: 'test-xblock-id' }, 'handleShowLegacyEditXBlockModal', 'test-xblock-id'],
    [messageTypes.closeXBlockEditorModal, {}, 'handleCloseLegacyEditorXBlockModal', undefined],
    [messageTypes.saveEditedXBlockData, {}, 'handleSaveEditedXBlockData', undefined],
    [messageTypes.refreshPositions, {}, 'handleFinishXBlockDragging', undefined],
  ])('calls %s with correct arguments', (messageType, payload, handlerKey, expectedArg) => {
    act(() => {
      result.current[messageType](payload);
    });

    expect(handlers[handlerKey]).toHaveBeenCalledTimes(1);
    if (expectedArg !== undefined) {
      expect(handlers[handlerKey]).toHaveBeenCalledWith(expectedArg);
    }
  });

  // Studio only sends `newXBlockEditor` for the block types it knows this app
  // edits; every other Edit click arrives as a legacy-modal request. This app
  // knows its own editors, so it opens one of those itself.
  describe('editXBlock routing', () => {
    const usageId = (type: string) => `block-v1:Test+101+2025+type@${type}+block@abc`;

    it('opens the built-in editor for a block type this app can edit', () => {
      act(() => {
        result.current[messageTypes.editXBlock]({ id: usageId('games') });
      });
      expect(handlers.handleEditXBlock).toHaveBeenCalledWith('games', usageId('games'));
      expect(handlers.handleShowLegacyEditXBlockModal).not.toHaveBeenCalled();
    });

    it('opens the legacy modal for a block type this app cannot edit', () => {
      act(() => {
        result.current[messageTypes.editXBlock]({ id: usageId('drag-and-drop-v2') });
      });
      expect(handlers.handleShowLegacyEditXBlockModal).toHaveBeenCalledWith(usageId('drag-and-drop-v2'));
      expect(handlers.handleEditXBlock).not.toHaveBeenCalled();
    });

    it('opens the built-in editor Studio asks for by type', () => {
      act(() => {
        result.current[messageTypes.newXBlockEditor]({ blockType: 'html', usageId: usageId('html') });
      });
      expect(handlers.handleEditXBlock).toHaveBeenCalledWith('html', usageId('html'));
      expect(handlers.handleShowLegacyEditXBlockModal).not.toHaveBeenCalled();
    });

    it('opens the legacy modal when Studio asks for this app\'s editor for a type it has none for', () => {
      act(() => {
        result.current[messageTypes.newXBlockEditor]({
          blockType: 'drag-and-drop-v2',
          usageId: usageId('drag-and-drop-v2'),
        });
      });
      expect(handlers.handleShowLegacyEditXBlockModal).toHaveBeenCalledWith(usageId('drag-and-drop-v2'));
      expect(handlers.handleEditXBlock).not.toHaveBeenCalled();
    });

    it('opens the built-in editor when Studio redirects to the edit page', () => {
      act(() => {
        result.current[messageTypes.handleRedirectToXBlockEditPage]({ type: 'html', locator: usageId('html') });
      });
      expect(handlers.handleEditXBlock).toHaveBeenCalledWith('html', usageId('html'));
      expect(handlers.handleShowLegacyEditXBlockModal).not.toHaveBeenCalled();
    });

    it('opens the legacy modal when the operator has opted out of a built-in editor', () => {
      mockWaffleFlags({ useNewPdfEditor: false });
      ({ result } = renderHook(() => useMessageHandlers(handlers), { wrapper }));
      act(() => {
        result.current[messageTypes.editXBlock]({ id: usageId('pdf') });
      });
      expect(handlers.handleShowLegacyEditXBlockModal).toHaveBeenCalledWith(usageId('pdf'));
      expect(handlers.handleEditXBlock).not.toHaveBeenCalled();
    });

    describe('on a site that removed the Text editor', () => {
      beforeEach(() => {
        addSlotOperations([
          { slotId: xblockEditorSlotId, op: WidgetOperationTypes.REMOVE, relatedId: textEditorWidgetId },
        ]);
        ({ result } = renderHook(() => useMessageHandlers(handlers), { wrapper }));
      });

      it.each([
        ['Edit', messageTypes.newXBlockEditor, { blockType: 'html', usageId: usageId('html') }],
        ['a new block', messageTypes.handleRedirectToXBlockEditPage, { type: 'html', locator: usageId('html') }],
      ])('opens the legacy modal when Studio asks for this app\'s editor (%s)', (_, messageType, payload) => {
        act(() => {
          result.current[messageType](payload);
        });
        expect(handlers.handleShowLegacyEditXBlockModal).toHaveBeenCalledWith(usageId('html'));
        expect(handlers.handleEditXBlock).not.toHaveBeenCalled();
      });
    });
  });
});
