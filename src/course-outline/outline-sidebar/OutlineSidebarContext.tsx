import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import { useToggle } from '@openedx/paragon';

import { useEscapeClick, useStateWithUrlSearchParam, useToggleWithValue } from '@src/hooks';
import { getAuthoringConfig } from '@src/config';
import { SelectionState } from '@src/data/types';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import { useCourseOutlineContext } from '@src/course-outline/CourseOutlineContext';
import { ContainerType } from '@src/generic/key-utils';
import { SidebarSlotStateContext, type SidebarSlotState } from '@src/generic/sidebar';

/**
 * The keys of the sidebar's built-in pages. A page a site adds goes by a key of its own, so the current page's key is
 * any string.
 */
export type OutlineSidebarPageKeys = 'help' | 'info' | 'add' | 'align';
export type OutlineFlow = {
  flowType: ContainerType;
  parentLocator: string;
  grandParentLocator?: string;
};

interface OutlineSidebarContextData {
  currentPageKey: string;
  setCurrentPageKey: (pageKey: string) => void;
  isCurrentFlowOn?: boolean;
  currentFlow?: OutlineFlow;
  startCurrentFlow: (flow: OutlineFlow) => void;
  stopCurrentFlow: () => void;
  currentTabKey?: string;
  setCurrentTabKey: (tabKey: string | undefined) => void;
  isOpen: boolean;
  open: () => void;
  toggle: () => void;
  selectedContainerState?: SelectionState;
  setSelectedContainerState: (selectedContainerState?: SelectionState) => void;
  openContainerInfoSidebar: (
    containerId: string,
    subsectionId?: string,
    sectionId?: string,
    index?: number,
  ) => void;
  /**
   * Opens the sidebar for a new container and keeps the current sidebar page
   */
  openContainerSidebar: (
    containerId: string,
    subsectionId?: string,
    sectionId?: string,
    index?: number,
  ) => void;
  clearSelection: () => void;
}

const OutlineSidebarContext = createContext<OutlineSidebarContextData | undefined>(undefined);

export const OutlineSidebarProvider = ({ children }: { children?: React.ReactNode; }) => {
  const [currentPageKey, setCurrentPageKeyState] = useStateWithUrlSearchParam<string>(
    'info' satisfies OutlineSidebarPageKeys,
    'sidebar',
    (value) => value ?? undefined,
    (value) => value,
  );
  const [
    isCurrentFlowOn,
    currentFlow,
    setCurrentFlow,
    stopCurrentFlow,
  ] = useToggleWithValue<OutlineFlow>();
  const [isOpen, open, , toggle] = useToggle(true);
  const [currentTabKey, setCurrentTabKey] = useState<string>();

  /**
   * Use this to store the selected container's information and should always contain full ancestor info.
   * If selected container is a section, set containerId and sectionId to same value and subsectionId should
   * be undefined.
   * If selected container is a subsection, set containerId and subsectionId to same value and sectionId
   * should be set to its parent section id.
   * If selected container is an unit, set containerId as unitId, subsectionId as its parent subsection's id
   * and sectionId should be set to its top parent section's id.
   */
  const {
    currentSelection: selectedContainerState,
    selectContainer: setSelectedContainerState,
    clearSelection,
    openContainerInfo,
  } = useCourseOutlineContext();

  const setCurrentPageKey = useCallback((pageKey: string) => {
    setCurrentPageKeyState(pageKey);
    setCurrentTabKey(undefined);
    stopCurrentFlow();
    open();
  }, [open, stopCurrentFlow]);

  const openContainerInfoSidebar = useCallback((
    containerId: string,
    subsectionId?: string,
    sectionId?: string,
    index?: number,
  ) => {
    openContainerInfo(containerId, subsectionId, sectionId, index);
    setCurrentPageKey('info');
  }, [openContainerInfo, setCurrentPageKey]);

  const openContainerSidebar = useCallback((
    containerId: string,
    subsectionId?: string,
    sectionId?: string,
    index?: number,
  ) => {
    setSelectedContainerState({
      currentId: containerId,
      subsectionId,
      sectionId,
      index,
    });
  }, [setSelectedContainerState]);

  /**
   * Starts add content flow.
   * The sidebar enters an add content flow which allows user to add content in a specific container.
   * A placeholder container is added in the location when the flow is started.
   */
  const startCurrentFlow = useCallback((flow: OutlineFlow) => {
    setCurrentPageKey('add');
    setCurrentFlow(flow);
  }, [setCurrentFlow, setCurrentPageKey]);

  useEscapeClick({
    onEscape: () => {
      stopCurrentFlow();
      clearSelection();
    },
    dependency: [stopCurrentFlow, clearSelection],
  });

  const context = useMemo<OutlineSidebarContextData>(
    () => ({
      currentPageKey,
      setCurrentPageKey,
      isCurrentFlowOn,
      currentFlow,
      startCurrentFlow,
      stopCurrentFlow,
      currentTabKey,
      setCurrentTabKey,
      isOpen,
      open,
      toggle,
      selectedContainerState,
      setSelectedContainerState,
      openContainerInfoSidebar,
      openContainerSidebar,
      clearSelection,
    }),
    [
      currentPageKey,
      setCurrentPageKey,
      isCurrentFlowOn,
      currentFlow,
      startCurrentFlow,
      stopCurrentFlow,
      currentTabKey,
      setCurrentTabKey,
      isOpen,
      open,
      toggle,
      selectedContainerState,
      setSelectedContainerState,
      openContainerInfoSidebar,
      openContainerSidebar,
      clearSelection,
    ],
  );

  // What the sidebar slot's layout needs: the page shown, and which of the built-in pages this user gets.
  const { canEditCourseContent } = useCourseAuthoringContext();
  const showAlignPage = !!getAuthoringConfig().ENABLE_TAGGING_TAXONOMY_PAGES;
  const slotState = useMemo<SidebarSlotState>(() => ({
    currentPageKey,
    setCurrentPageKey,
    isOpen,
    toggle,
    pageStatus: {
      add: { hidden: !canEditCourseContent },
      align: { hidden: !showAlignPage },
    },
  }), [currentPageKey, setCurrentPageKey, isOpen, toggle, canEditCourseContent, showAlignPage]);

  return (
    <OutlineSidebarContext.Provider value={context}>
      <SidebarSlotStateContext.Provider value={slotState}>
        {children}
      </SidebarSlotStateContext.Provider>
    </OutlineSidebarContext.Provider>
  );
};

export function useOutlineSidebarContext(): OutlineSidebarContextData {
  const ctx = useContext(OutlineSidebarContext);
  if (ctx === undefined) {
    /* istanbul ignore next: impossible in production, all consumers inside provider */
    throw new Error('useOutlineSidebarContext() was used in a component without a <OutlineSidebarProvider> ancestor.');
  }
  return ctx;
}
