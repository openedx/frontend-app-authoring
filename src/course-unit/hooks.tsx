import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useToggle } from '@openedx/paragon';
import { camelCaseObject } from '@openedx/frontend-base';
import { useQueryClient } from '@tanstack/react-query';

import { useUnlinkDownstream } from '@src/generic/unlink-modal';
import { useClipboard } from '@src/generic/clipboard';
import { getCmsOrigin, useCmsMessageListener } from '@src/generic/hooks';
import { useIframe } from '@src/generic/hooks/context/hooks';
import { COURSE_BLOCK_NAMES, iframeMessageTypes, NOTIFICATION_MESSAGES } from '@src/constants';
import type { CreateCourseXBlockType } from '@src/course-outline/data/api';

import { messageTypes } from './constants';
import { STATIC_FILE_NOTICES_STORAGE_KEY, useCourseUnitContext } from './CourseUnitContext';
import {
  courseUnitQueryKeys,
  unitPageQueryOptions,
  useCourseSectionVertical,
  useCourseVerticalChildren,
  useCreateCourseXBlock,
  useDeleteUnitItem,
  useDuplicateUnitItem,
  useEditUnitDisplayName,
  useMoveUnitItem,
  useRefreshCourseUnit,
  useReloadCourseUnit,
} from './data/apiHooks';
import { getAuthoringPath } from '@src/paths';
import type { XBlockTypes } from './xblock-container-iframe/types';

/**
 * The children of the container. The API sends more fields than `CourseContainerChildrenData`
 * lists, and the XBlock iframe needs some of them.
 */
interface UnitPageChildren {
  children: XBlockTypes[];
  canPasteComponent?: boolean;
  isPublished?: boolean;
}

const emptyChildren: UnitPageChildren = {
  children: [],
  isPublished: true,
};

export const useCourseUnit = ({
  courseId,
  blockId,
}: { courseId: string; blockId: string; }) => {
  const [searchParams] = useSearchParams();
  const { sendMessageToIframe } = useIframe();
  const [addComponentTemplateData, setAddComponentTemplateData] = useState(undefined);
  const [isMoveModalOpen, openMoveModal, closeMoveModal] = useToggle(false);
  const {
    isTitleEditFormOpen,
    setIsTitleEditFormOpen,
    movedXBlockParams,
    updateMovedXBlockParams,
    staticFileNotices,
    isSavingFailed,
    savingErrorMessage,
  } = useCourseUnitContext();

  const sectionVerticalQuery = useCourseSectionVertical(blockId, unitPageQueryOptions);
  const childrenQuery = useCourseVerticalChildren(blockId, unitPageQueryOptions);
  const isLoading = sectionVerticalQuery.isLoading || childrenQuery.isLoading;
  const isLoadingFailed = sectionVerticalQuery.isLoadingError;
  const { draftPreviewLink, publishedPreviewLink } = sectionVerticalQuery.data ?? {};
  const courseUnit = sectionVerticalQuery.data?.xblockInfo ?? {};
  const courseVerticalChildren = (childrenQuery.data as UnitPageChildren | undefined) ?? emptyChildren;
  const navigate = useNavigate();
  const { currentlyVisibleToStudents } = courseUnit;
  const { sharedClipboardData, showPasteXBlock, showPasteUnit } = useClipboard();
  const { canPasteComponent } = courseVerticalChildren;
  const { displayName: unitTitle, category: unitCategory } = courseUnit;
  const sequenceId = courseUnit.ancestorInfo?.ancestors[0]?.id;
  const sectionId = courseUnit.ancestorInfo?.ancestors[1]?.id;
  const isUnitVerticalType = unitCategory === COURSE_BLOCK_NAMES.vertical.id;
  const isUnitLegacyLibraryType = unitCategory === COURSE_BLOCK_NAMES.libraryContent.id;
  const isSplitTestType = unitCategory === COURSE_BLOCK_NAMES.splitTest.id;
  const isProblemBankType = [
    COURSE_BLOCK_NAMES.legacyLibraryContent.id,
    COURSE_BLOCK_NAMES.itembank.id,
  ].includes(unitCategory);
  // True for generic container XBlocks that are not one of the specially-handled types above.
  // These containers can also host add-component buttons via the MFE native strip.
  const isGenericContainerType = !isUnitVerticalType && !isSplitTestType && !isProblemBankType &&
    !isUnitLegacyLibraryType && !!unitCategory;

  const headerNavigationsActions = {
    handleViewLive: () => {
      window.open(publishedPreviewLink, '_blank');
    },
    handlePreview: () => {
      window.open(draftPreviewLink, '_blank');
    },
    handleEdit: () => {
      sendMessageToIframe(messageTypes.editXBlock, { id: courseUnit.id }, window);
    },
  };

  const handleTitleEdit = () => {
    setIsTitleEditFormOpen(!isTitleEditFormOpen);
  };

  const editDisplayNameMutation = useEditUnitDisplayName(blockId);
  const handleTitleEditSubmit = (displayName: string) => {
    if (unitTitle !== displayName) {
      editDisplayNameMutation.mutate(displayName);
    }

    handleTitleEdit();
  };

  const handleNavigate = (id) => {
    if (sequenceId) {
      const path = getAuthoringPath(`/course/${courseId}/container/${blockId}/${id}`);
      // Stay on the same page, adding the subsection to its address. Replace the history entry, and do not scroll.
      const options = { replace: true, preventScrollReset: true };
      if (searchParams.size) {
        navigate({
          pathname: path,
          search: `?${searchParams}`,
        }, options);
      } else {
        navigate(path, options);
      }
    }
  };

  const { mutateAsync: unlinkDownstream } = useUnlinkDownstream();
  const deleteMutation = useDeleteUnitItem(blockId);
  const duplicateMutation = useDuplicateUnitItem(blockId);
  const undoMoveMutation = useMoveUnitItem({ courseId, unitId: blockId }, NOTIFICATION_MESSAGES.undoMoving);
  const reloadCourseUnit = useReloadCourseUnit(blockId);
  const refreshCourseUnit = useRefreshCourseUnit(blockId);

  const unitXBlockActions = {
    handleDelete: async (XBlockId: string) => {
      try {
        await deleteMutation.mutateAsync(XBlockId);
      } catch {
        // The error alert shows the failure.
        return;
      }
      sendMessageToIframe(messageTypes.completeXBlockDeleting, { locator: XBlockId });
    },
    handleDuplicate: async (XBlockId: string) => {
      // `mutateAsync()`, not `mutate()` with an `onSuccess`: a second duplicate started before
      // this one is done would replace that `onSuccess`, and the iframe would miss this copy.
      let result: { courseKey: string; locator: string; };
      try {
        result = await duplicateMutation.mutateAsync(XBlockId);
      } catch {
        // The error alert shows the failure.
        return;
      }
      sendMessageToIframe(
        messageTypes.completeXBlockDuplicating,
        { courseKey: result.courseKey, locator: result.locator },
      );
    },
    handleUnlink: async (XBlockId: string) => {
      await unlinkDownstream({
        downstreamBlockId: XBlockId,
        subsectionId: sequenceId,
        sectionId,
      });
      // Not awaited: the caller closes the Unlink modal while the children load.
      void reloadCourseUnit('children');
    },
  };

  const handleRollbackMovedXBlock = async () => {
    const {
      sourceLocator,
      targetParentLocator,
      title,
      currentParentLocator = '',
    } = movedXBlockParams;
    try {
      await undoMoveMutation.mutateAsync({ sourceLocator, targetParentLocator: currentParentLocator });
    } catch {
      // The error alert shows the failure.
      return;
    }
    updateMovedXBlockParams({
      title,
      isSuccess: true,
      isUndo: true,
      sourceLocator,
      targetParentLocator,
      currentParentLocator,
    });
    sendMessageToIframe(messageTypes.rollbackMovedXBlock, { locator: sourceLocator });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCloseXBlockMovedAlert = () => {
    updateMovedXBlockParams({ isSuccess: false });
  };

  const handleNavigateToTargetUnit = () => {
    navigate(getAuthoringPath(`/course/${courseId}/container/${movedXBlockParams.targetParentLocator}`));
  };

  const receiveMessage = useCallback(({ data }) => {
    const { payload, type } = data;

    if (type === messageTypes.handleViewXBlockContent) {
      const { usageId } = payload;
      navigate(getAuthoringPath(`/course/${courseId}/container/${usageId}/${sequenceId}`));
    }

    if (type === messageTypes.handleViewGroupConfigurations) {
      const { usageId } = payload;
      const groupId = usageId.split('#').pop();
      navigate(getAuthoringPath(`/course/${courseId}/group_configurations#${groupId}`));
    }

    if (type === messageTypes.showComponentTemplates) {
      setAddComponentTemplateData(camelCaseObject(payload));
    }
  }, [courseId, sequenceId]);

  useCmsMessageListener(receiveMessage);

  useEffect(() => {
    // Put the subsection in the URL, once it's known.
    handleNavigate(sequenceId);
    updateMovedXBlockParams({ isSuccess: false });
  }, [courseId, blockId, sequenceId]);

  useEffect(() => {
    const handlePageRefreshUsingStorage = (event) => {
      // ignoring tests for if block, because it triggers when someone
      // edits the component using editor which has a separate store
      /* istanbul ignore next */
      if (event.key === 'courseRefreshTriggerOnComponentEditSave') {
        void refreshCourseUnit();
        localStorage.removeItem(event.key);
      }
    };

    window.addEventListener('storage', handlePageRefreshUsingStorage);
    return () => {
      window.removeEventListener('storage', handlePageRefreshUsingStorage);
    };
  }, [refreshCourseUnit]);

  return {
    sequenceId,
    courseUnit,
    unitTitle,
    unitCategory,
    isLoadingFailed,
    isSavingFailed,
    savingErrorMessage,
    staticFileNotices,
    currentlyVisibleToStudents,
    isLoading,
    isTitleEditFormOpen,
    isUnitVerticalType,
    isUnitLegacyLibraryType,
    isSplitTestType,
    isProblemBankType,
    isGenericContainerType,
    sharedClipboardData,
    showPasteXBlock,
    showPasteUnit,
    unitXBlockActions,
    headerNavigationsActions,
    handleTitleEdit,
    handleTitleEditSubmit,
    courseVerticalChildren,
    canPasteComponent,
    isMoveModalOpen,
    openMoveModal,
    closeMoveModal,
    handleRollbackMovedXBlock,
    handleCloseXBlockMovedAlert,
    movedXBlockParams,
    handleNavigateToTargetUnit,
    addComponentTemplateData,
    setAddComponentTemplateData,
  };
};

export interface CreateCourseXBlockParams {
  /** The usage key string of the parent that will contain this new block */
  parentLocator: string;
  /** The XBlock type to create. Note: a "type" field is ignored - don't add that here. */
  category?: string;
  /**
   * The XBlock type to create. Ignored on the backend, but our frontend code accepts it instead of `category` and
   * sets `category` to this value.
   * @deprecated
   */
  type?: string;
  /** Template to use for the XBlock's initial content */
  boilerplate?: string | null;
  /** If we're linking in a block from a library, this is the upstream usage key in that library */
  libraryContentKey?: string;
  /** Specify this to paste from clipboard rather than creating a blank component. */
  stagedContent?: 'clipboard';
}

export const useHandleCreateNewCourseXBlock = ({ blockId }: { blockId: string; }) => {
  const queryClient = useQueryClient();
  const { sendMessageToIframe } = useIframe();
  const { setStaticFileNotices } = useCourseUnitContext();
  const addMutation = useCreateCourseXBlock(blockId);
  const pasteMutation = useCreateCourseXBlock(blockId, NOTIFICATION_MESSAGES.pasting);

  return async (
    body: CreateCourseXBlockParams,
    callback?: (args: { courseKey: string; locator: string; }) => void,
  ): Promise<void> => {
    const mutation = body.stagedContent ? pasteMutation : addMutation;
    let result;
    try {
      result = await mutation.mutateAsync(body as CreateCourseXBlockType);
    } catch {
      // The error alert shows the failure.
      return;
    }
    const formattedResult = camelCaseObject(result);
    if (body.stagedContent) {
      // A unit pasted into the subsection gets its own page: the notices travel there in localStorage.
      localStorage.setItem(STATIC_FILE_NOTICES_STORAGE_KEY, JSON.stringify(formattedResult.staticFileNotices));
      setStaticFileNotices(formattedResult.staticFileNotices);

      if (body.parentLocator.includes('vertical')) {
        localStorage.removeItem(STATIC_FILE_NOTICES_STORAGE_KEY);
      }
    }
    if (callback) {
      callback(result);
    } else {
      sendMessageToIframe(messageTypes.addXBlock, { data: result });
    }
    if (body.category !== 'vertical') {
      // The unit now has unpublished changes.
      await queryClient.invalidateQueries({ queryKey: courseUnitQueryKeys.sectionVertical(blockId) });
    }
  };
};

/**
 * Custom hook that restores the scroll position from `localStorage` after a page reload.
 * It listens for a `plugin.resize` message event and scrolls the window to the saved position
 * after a 1-second delay, provided no new resize messages are received during that time.
 *
 * @param {string} [storageKey='createXBlockLastYPosition'] -
 * The key used to store the last scroll position in `localStorage`.
 */
export const useScrollToLastPosition = (storageKey = 'createXBlockLastYPosition') => {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [hasLastPosition, setHasLastPosition] = useState(() => !!localStorage.getItem(storageKey));

  const scrollToLastPosition = useCallback(() => {
    const lastYPosition = localStorage.getItem(storageKey);
    if (!lastYPosition) {
      setHasLastPosition(false);
      return;
    }

    const yPosition = parseInt(lastYPosition, 10);
    if (!Number.isNaN(yPosition)) {
      window.scrollTo({ top: yPosition, behavior: 'smooth' });
      localStorage.removeItem(storageKey);
      setHasLastPosition(false);
    }
  }, [storageKey]);

  const handleMessage = useCallback((event) => {
    if (event.origin === getCmsOrigin() && event.data?.type === iframeMessageTypes.resize) {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = setTimeout(scrollToLastPosition, 1000);
    }
  }, [scrollToLastPosition]);

  useEffect(() => {
    if (!hasLastPosition) {
      return undefined;
    }

    window.addEventListener('message', handleMessage);

    return () => {
      window.removeEventListener('message', handleMessage);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [hasLastPosition, handleMessage]);

  return null;
};
