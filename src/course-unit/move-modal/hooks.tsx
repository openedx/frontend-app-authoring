import {
  useCallback,
  useEffect,
  useState,
  useMemo,
} from 'react';
import { useParams } from 'react-router-dom';
import { useMediaQuery } from 'react-responsive';
import { breakpoints } from '@openedx/paragon';
import { useIntl } from '@openedx/frontend-base';

import { useCmsMessageListener } from '../../generic/hooks';
import { useCourseOutlineInfo, useMoveUnitItem } from '../data/apiHooks';
import type { CourseOutlineData } from '../data/types';
import { useCourseUnitContext } from '../CourseUnitContext';
import { useIframe } from '../../generic/hooks/context/hooks';
import { messageTypes } from '../constants';
import { CATEGORIES, MOVE_DIRECTIONS } from './constants';
import {
  findParentIds,
  getBreadcrumbs,
  getXBlockType,
  isValidCategory,
} from './utils';
import {
  IState,
  IUseMoveModalParams,
  IUseMoveModalReturn,
  IXBlockInfo,
} from './interfaces';

/** The unit sidebar's Move action sends `showMoveXBlockModal` to the page itself (`dispatchShowMoveXBlockModal()`). */
const selfMessageTypes = [messageTypes.showMoveXBlockModal];

/** The outline before it's loaded. A constant, so that it doesn't change on every render. */
const emptyOutline = {} as CourseOutlineData;

// eslint-disable-next-line import/prefer-default-export
export const useMoveModal = ({
  isOpenModal,
  closeModal,
  openModal,
  courseId,
}: IUseMoveModalParams): IUseMoveModalReturn => {
  const { blockId = '' } = useParams<{ blockId: string; }>();
  const intl = useIntl();
  const { sendMessageToIframe } = useIframe();
  const { updateMovedXBlockParams, reportSavingError } = useCourseUnitContext();
  const {
    data: courseOutlineInfo = emptyOutline,
    isLoading: isFirstLoad,
    isReloading,
    isSuccess: isCourseOutlineInfoLoaded,
    error: courseOutlineInfoError,
  } = useCourseOutlineInfo(courseId, isOpenModal);
  // After a move, the outline is loaded again: don't show the old one meanwhile.
  const isLoading = isFirstLoad || isReloading;
  const moveMutation = useMoveUnitItem({ courseId, unitId: blockId });

  useEffect(() => {
    if (courseOutlineInfoError) {
      reportSavingError(courseOutlineInfoError);
    }
  }, [courseOutlineInfoError, reportSavingError]);

  const initialValues = useMemo<IState>(() => ({
    childrenInfo: { children: courseOutlineInfo.childInfo?.children ?? [], category: CATEGORIES.KEYS.section },
    parentInfo: { parent: courseOutlineInfo, category: CATEGORIES.KEYS.course },
    isValidMove: false,
    sourceXBlockInfo: { current: {} as IXBlockInfo, parent: {} as IXBlockInfo },
    visitedAncestors: [courseOutlineInfo],
  }), [courseOutlineInfo]);

  const [state, setState] = useState<IState>(initialValues);

  const isExtraSmall = useMediaQuery({ maxWidth: breakpoints.extraSmall.maxWidth });

  const currentXBlockParentIds = useMemo(
    () => findParentIds(courseOutlineInfo, state.sourceXBlockInfo.current.id as string),
    [courseOutlineInfo, state.sourceXBlockInfo.current.id],
  );

  const receiveMessage = useCallback(({ data }: { data: any; }) => {
    const { payload, type } = data;

    if (type === messageTypes.showMoveXBlockModal) {
      setState((prevState) => ({
        ...prevState,
        sourceXBlockInfo: {
          current: payload.sourceXBlockInfo,
          parent: payload.sourceParentXBlockInfo,
        },
      }));
      openModal();
    }
  }, [openModal]);

  useCmsMessageListener(receiveMessage, selfMessageTypes);

  const updateParentItemsData = useCallback((direction?: string, newParentIndex?: string) => {
    setState((prevState: IState) => {
      if (!direction) {
        return {
          ...prevState,
          parentInfo: {
            parent: initialValues.parentInfo.parent,
            category: initialValues.parentInfo.category,
          },
          visitedAncestors: [initialValues.parentInfo.parent],
        };
      }

      if (
        direction === MOVE_DIRECTIONS.forward && newParentIndex !== undefined
        && prevState.childrenInfo.children[newParentIndex]
      ) {
        const newParent = prevState.childrenInfo.children[newParentIndex];
        return {
          ...prevState,
          parentInfo: {
            parent: newParent,
            category: prevState.parentInfo.category,
          },
          visitedAncestors: [...prevState.visitedAncestors, newParent],
        };
      }

      if (
        direction === MOVE_DIRECTIONS.backward && newParentIndex !== undefined
        && prevState.visitedAncestors[newParentIndex]
      ) {
        return {
          ...prevState,
          parentInfo: {
            parent: prevState.visitedAncestors[newParentIndex],
            category: prevState.parentInfo.category,
          },
          visitedAncestors: prevState.visitedAncestors.slice(0, parseInt(newParentIndex, 10) + 1),
        };
      }

      return prevState;
    });
  }, [initialValues]);

  const handleXBlockClick = useCallback((newParentIndex: string) => {
    updateParentItemsData(MOVE_DIRECTIONS.forward, newParentIndex);
  }, [updateParentItemsData]);

  const handleBreadcrumbsClick = useCallback((newParentIndex: string) => {
    updateParentItemsData(MOVE_DIRECTIONS.backward, newParentIndex);
  }, [updateParentItemsData]);

  const updateChildrenItemsData = useCallback(() => {
    setState((prevState: IState) => ({
      ...prevState,
      childrenInfo: {
        ...prevState.childrenInfo,
        children: prevState.parentInfo.parent?.childInfo?.children || [],
      },
    }));
  }, []);

  const getCategoryText = useCallback(() => (
    intl.formatMessage(CATEGORIES.TEXT[state.childrenInfo.category]) || ''
  ), [intl, state.childrenInfo.category]);

  const breadcrumbs = useMemo(() => (
    getBreadcrumbs(state.visitedAncestors, intl.formatMessage)
  ), [state.visitedAncestors]);

  const setDisplayedXBlocksCategories = useCallback(() => {
    setState((prevState) => {
      const childCategory = CATEGORIES.KEYS.component;
      const newParentCategory = getXBlockType(prevState.parentInfo.parent?.category || '');

      if (prevState.parentInfo.category !== newParentCategory) {
        return {
          ...prevState,
          parentInfo: {
            ...prevState.parentInfo,
            category: newParentCategory,
          },
          childrenInfo: {
            ...prevState.childrenInfo,
            category: CATEGORIES.RELATION_MAP[newParentCategory] || childCategory,
          },
        };
      }
      return prevState;
    });
  }, []);

  const handleCLoseModal = useCallback(() => {
    setState(initialValues);
    closeModal();
  }, [initialValues, closeModal]);

  const enableMoveOperation = useCallback((targetParentXBlockInfo: IXBlockInfo) => {
    const isValid = isValidCategory(state.sourceXBlockInfo.parent, targetParentXBlockInfo)
      && state.sourceXBlockInfo.parent.id !== targetParentXBlockInfo.id // different parent
      && state.sourceXBlockInfo.current.id !== targetParentXBlockInfo.id; // different source item

    setState((prevState) => ({
      ...prevState,
      isValidMove: isValid,
    }));
  }, [isValidCategory, state.sourceXBlockInfo]);

  const handleMoveXBlock = useCallback(async () => {
    const lastAncestor = state.visitedAncestors[state.visitedAncestors.length - 1];
    const sourceLocator = state.sourceXBlockInfo.current.id as string;
    const targetParentLocator = lastAncestor.id as string;
    try {
      // Resolves right after the move, before the unit is refetched.
      await moveMutation.mutateAsync({ sourceLocator, targetParentLocator });
    } catch {
      // The error alert shows the failure.
      return;
    }
    updateMovedXBlockParams({
      title: state.sourceXBlockInfo.current.displayName as string,
      isSuccess: true,
      isUndo: false,
      sourceLocator,
      targetParentLocator,
      currentParentLocator: blockId,
    });
    sendMessageToIframe(messageTypes.completeXBlockMoving, { locator: sourceLocator });
    closeModal();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [state, moveMutation, updateMovedXBlockParams, blockId, closeModal]);

  useEffect(() => {
    if (isOpenModal && isCourseOutlineInfoLoaded) {
      updateParentItemsData();
    }
  }, [isCourseOutlineInfoLoaded, isOpenModal, updateParentItemsData]);

  useEffect(() => {
    if (isOpenModal && isCourseOutlineInfoLoaded) {
      updateChildrenItemsData();
      setDisplayedXBlocksCategories();
      enableMoveOperation(state.parentInfo.parent);
    }
  }, [
    state.parentInfo,
    isOpenModal,
    isCourseOutlineInfoLoaded,
    updateChildrenItemsData,
    setDisplayedXBlocksCategories,
    enableMoveOperation,
  ]);

  return {
    isLoading,
    isValidMove: state.isValidMove,
    isExtraSmall,
    parentInfo: state.parentInfo,
    childrenInfo: state.childrenInfo,
    displayName: state.sourceXBlockInfo.current.displayName,
    sourceXBlockId: state.sourceXBlockInfo.current.id,
    categoryText: getCategoryText(),
    breadcrumbs,
    currentXBlockParentIds,
    handleXBlockClick,
    handleBreadcrumbsClick,
    handleCLoseModal,
    handleMoveXBlock,
  };
};
