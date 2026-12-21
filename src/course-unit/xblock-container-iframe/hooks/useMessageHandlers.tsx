import { useMemo } from 'react';
import { debounce } from 'lodash';

import { useClipboard } from '@src/generic/clipboard';
import { getBlockType } from '@src/generic/key-utils';
import { useWaffleFlags } from '@src/data/apiHooks';
import { hasBuiltInEditor } from '@src/editors/hasBuiltInEditor';
import { messageTypes } from '@src/course-unit/constants';
import { NOTIFICATION_MESSAGES } from '@src/constants';

import { MessageHandlersTypes, UseMessageHandlersTypes, XBlockEditorRequest } from './types';

/**
 * Hook for creating message handlers used to handle iframe messages.
 *
 * @param params - The parameters required to create message handlers.
 * @returns {MessageHandlersTypes} - An object mapping message types to their handler functions.
 */
export const useMessageHandlers = ({
  courseId,
  reportSavingError,
  setIframeOffset,
  handleDeleteXBlock,
  handleDuplicateXBlock,
  handleUnlinkXBlock,
  handleScrollToXBlock,
  handleManageXBlockAccess,
  handleShowLegacyEditXBlockModal,
  handleCloseLegacyEditorXBlockModal,
  handleSaveEditedXBlockData,
  handleFinishXBlockDragging,
  handleOpenManageTagsModal,
  handleShowProcessingNotification,
  handleHideProcessingNotification,
  handleEditXBlock,
  handleRefreshIframe,
  handleXBlockSelected,
}: UseMessageHandlersTypes): MessageHandlersTypes => {
  const { copyToClipboard } = useClipboard();
  const waffleFlags = useWaffleFlags(courseId);

  return useMemo(() => {
    /**
     * The one place a block's editor opens from the iframe.
     *
     * Studio sends `newXBlockEditor` (and `handleRedirectToXBlockEditPage`) only for the block types
     * it knows this app edits, asking for this app's editor; every other Edit click arrives as
     * `editXBlock`, asking for its legacy modal. This app knows its own editors, so a block it can
     * edit opens here either way, without Studio having to be told about each new block type.
     */
    const openXBlockEditor = (request: XBlockEditorRequest) => {
      const { usageId } = request;
      if (request.editor === 'authoring') {
        handleEditXBlock(request.blockType, usageId);
        return;
      }
      const legacyBlockType = getBlockType(usageId, 'empty');
      if (legacyBlockType && hasBuiltInEditor(legacyBlockType, waffleFlags)) {
        handleEditXBlock(legacyBlockType, usageId);
        return;
      }
      handleShowLegacyEditXBlockModal(usageId);
    };

    return {
      [messageTypes.copyXBlock]: ({ usageId }) => copyToClipboard(usageId),
      [messageTypes.deleteXBlock]: ({ usageId }) => handleDeleteXBlock(usageId),
      [messageTypes.unlinkXBlock]: ({ usageId }) => handleUnlinkXBlock(usageId),
      [messageTypes.newXBlockEditor]: ({ blockType, usageId }) =>
        openXBlockEditor({
          usageId,
          blockType,
          editor: 'authoring',
        }),
      [messageTypes.duplicateXBlock]: ({ usageId }) => handleDuplicateXBlock(usageId),
      [messageTypes.manageXBlockAccess]: ({ usageId }) => handleManageXBlockAccess(usageId),
      [messageTypes.scrollToXBlock]: debounce(({ scrollOffset }) => handleScrollToXBlock(scrollOffset), 1000),
      [messageTypes.toggleCourseXBlockDropdown]: ({
        courseXBlockDropdownHeight,
      }) => setIframeOffset(courseXBlockDropdownHeight),
      [messageTypes.editXBlock]: ({ id }) => openXBlockEditor({ usageId: id, editor: 'legacy' }),
      [messageTypes.closeXBlockEditorModal]: handleCloseLegacyEditorXBlockModal,
      [messageTypes.saveEditedXBlockData]: handleSaveEditedXBlockData,
      [messageTypes.studioAjaxError]: ({ error }) => reportSavingError(error),
      [messageTypes.refreshPositions]: handleFinishXBlockDragging,
      [messageTypes.refreshIframe]: handleRefreshIframe,
      [messageTypes.openManageTags]: (payload) => handleOpenManageTagsModal(payload.contentId),
      [messageTypes.addNewComponent]: () => handleShowProcessingNotification(NOTIFICATION_MESSAGES.adding),
      [messageTypes.pasteNewComponent]: () => handleShowProcessingNotification(NOTIFICATION_MESSAGES.pasting),
      [messageTypes.copyXBlockLegacy]: /* istanbul ignore next */ () =>
        handleShowProcessingNotification(
          NOTIFICATION_MESSAGES.copying,
        ),
      [messageTypes.hideProcessingNotification]: handleHideProcessingNotification,
      [messageTypes.handleRedirectToXBlockEditPage]: (payload) =>
        openXBlockEditor({
          usageId: payload.locator,
          blockType: payload.type,
          editor: 'authoring',
        }),
      [messageTypes.xblockSelected]: ({ contentId }) => handleXBlockSelected(contentId),
    };
  }, [
    courseId,
    reportSavingError,
    handleDeleteXBlock,
    handleUnlinkXBlock,
    handleDuplicateXBlock,
    handleManageXBlockAccess,
    handleScrollToXBlock,
    copyToClipboard,
    handleXBlockSelected,
    handleEditXBlock,
    handleShowLegacyEditXBlockModal,
    waffleFlags,
  ]);
};
