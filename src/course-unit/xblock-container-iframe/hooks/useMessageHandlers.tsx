import { useMemo } from 'react';
import { debounce } from 'lodash';

import { useClipboard } from '@src/generic/clipboard';
import { getBlockType } from '@src/generic/key-utils';
import { useWaffleFlags } from '@src/data/apiHooks';
import { useXBlockEditors } from '@src/slots/XBlockEditorSlot/useXBlockEditors';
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
  const { hasBuiltInEditor } = useXBlockEditors();

  return useMemo(() => {
    /**
     * Opens a block's editor from the iframe. Studio sends `newXBlockEditor` (or `handleRedirectToXBlockEditPage`)
     * for the block types it knows this app edits, and `editXBlock` (asking for its legacy modal) for the rest. Both
     * open this app's editor when the site has one for the block's type, so Studio need not know every type.
     * If a site removed a type's editor widget, its blocks get the legacy modal. Studio checks the course's opt-out
     * flags before it sends `newXBlockEditor`, so this checks them for `editXBlock` only.
     */
    const openXBlockEditor = (request: XBlockEditorRequest) => {
      const { usageId } = request;
      const blockType = request.editor === 'authoring' ? request.blockType : getBlockType(usageId, 'empty');
      const hasEditor = !!blockType && (
        request.editor === 'authoring' ? hasBuiltInEditor(blockType) : hasBuiltInEditor(blockType, waffleFlags)
      );
      if (blockType && hasEditor) {
        handleEditXBlock(blockType, usageId);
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
    hasBuiltInEditor,
  ]);
};
