import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import { useToggle } from '@openedx/paragon';
import { useStateWithUrlSearchParam } from '@src/hooks';
import { useIframe } from '@src/generic/hooks/context/hooks';
import { useParams } from 'react-router-dom';
import { getAuthoringConfig } from '@src/config';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import { SidebarSlotStateContext, type SidebarSlotState } from '@src/generic/sidebar';
import { messageTypes } from '../constants';
import { useCourseUnitXBlockInfo } from '../data/apiHooks';
import messages from './messages';

/**
 * The keys of the sidebar's built-in pages. A page a site adds goes by a key of its own, so the current page's key is
 * any string.
 */
export type UnitSidebarPageKeys = 'info' | 'add' | 'align';

interface UnitSidebarContextData {
  currentPageKey: string;
  setCurrentPageKey: (pageKey?: string, componentId?: string | null) => void;
  currentTabKey?: string;
  setCurrentTabKey: (tabKey: string | undefined) => void;
  selectedComponentId?: string;
  setSelectedComponentId: (componentId?: string) => void;
  isOpen: boolean;
  open: () => void;
  toggle: () => void;
  readOnly: boolean;
  /*
   * There are other blocks that use the same unit screen and sidebars.
   * For example: Conditional block, Content Experiments block.
   */
  isVertical: boolean;
  currentItemCategory?: string;
}

const UnitSidebarContext = createContext<UnitSidebarContextData | undefined>(undefined);

export const UnitSidebarProvider = ({
  children,
  readOnly,
}: {
  children?: React.ReactNode;
  readOnly: boolean;
}) => {
  const { sendMessageToIframe } = useIframe();
  const [currentPageKey, setCurrentPageKeyState] = useStateWithUrlSearchParam<string>(
    'info' satisfies UnitSidebarPageKeys,
    'sidebar',
    (value) => value ?? undefined,
    (value) => value,
  );
  const [currentTabKey, setCurrentTabKey] = useState<string>();
  const [selectedComponentId, setSelectedComponentId] = useState<string>();
  const [isOpen, open, , toggle] = useToggle(true);

  const { blockId } = useParams();
  const { data: currentItemData } = useCourseUnitXBlockInfo(blockId);
  const currentItemCategory = currentItemData?.category;
  const isVertical = currentItemCategory === 'vertical';

  const setCurrentPageKey = useCallback(/* istanbul ignore next */ (
    pageKey?: string,
    componentId?: string | null,
  ) => {
    // Reset tab
    setCurrentTabKey(undefined);
    if (pageKey) {
      setCurrentPageKeyState(pageKey);
    } else if (componentId && currentPageKey === 'add') {
      // Components do not have add sidebar, in this case, open the info by default
      setCurrentPageKeyState('info');
    }
    if (componentId !== undefined) {
      setSelectedComponentId(componentId === null ? undefined : componentId);
    }
    if (componentId === null) {
      // Deselect the component
      sendMessageToIframe(messageTypes.clearSelection, null);
    }
    open();
  }, [open, currentPageKey]);

  const context = useMemo<UnitSidebarContextData>(
    () => ({
      currentPageKey,
      setCurrentPageKey,
      currentTabKey,
      setCurrentTabKey,
      selectedComponentId,
      setSelectedComponentId,
      isOpen,
      open,
      toggle,
      readOnly,
      isVertical,
      currentItemCategory,
    }),
    [
      currentPageKey,
      setCurrentPageKey,
      currentTabKey,
      setCurrentTabKey,
      selectedComponentId,
      setSelectedComponentId,
      isOpen,
      open,
      toggle,
      readOnly,
      isVertical,
      currentItemCategory,
    ],
  );

  return (
    <UnitSidebarContext.Provider value={context}>
      {children}
    </UnitSidebarContext.Provider>
  );
};

/**
 * Gives the unit sidebar slot's layout the state it needs. Render it inside `UnitSidebarProvider`. The state is the
 * sidebar page shown, and which built-in pages this user sees for this unit. The Add page shows only to users who can
 * edit the unit. It is disabled while a component is selected, and in a split test, since neither takes new content.
 */
export const UnitSidebarSlotStateProvider = ({ children }: { children?: React.ReactNode; }) => {
  const {
    currentPageKey,
    setCurrentPageKey,
    isOpen,
    toggle,
    readOnly,
    selectedComponentId,
    currentItemCategory,
  } = useUnitSidebarContext();
  const { canEditCourseContent } = useCourseAuthoringContext();
  const showAlignPage = !!getAuthoringConfig().ENABLE_TAGGING_TAXONOMY_PAGES;
  const disableAddPage = selectedComponentId !== undefined || currentItemCategory === 'split_test';

  const slotState = useMemo<SidebarSlotState>(() => ({
    currentPageKey,
    // Switching pages with the sidebar's buttons keeps the selected component.
    setCurrentPageKey: (pageKey: string) => setCurrentPageKey(pageKey),
    isOpen,
    toggle,
    pageStatus: {
      add: {
        hidden: readOnly || !canEditCourseContent,
        disabled: disableAddPage,
        tooltip: disableAddPage ? messages.sidebarDisabledAddTooltip : undefined,
      },
      align: { hidden: !showAlignPage },
    },
  }), [
    currentPageKey,
    setCurrentPageKey,
    isOpen,
    toggle,
    readOnly,
    canEditCourseContent,
    disableAddPage,
    showAlignPage,
  ]);

  return (
    <SidebarSlotStateContext.Provider value={slotState}>
      {children}
    </SidebarSlotStateContext.Provider>
  );
};

export function useUnitSidebarContext(raiseError?: true): UnitSidebarContextData;
export function useUnitSidebarContext(raiseError?: boolean): UnitSidebarContextData | undefined;
export function useUnitSidebarContext(raiseError: boolean = true): UnitSidebarContextData | undefined {
  const ctx = useContext(UnitSidebarContext);
  if (ctx === undefined && raiseError) {
    /* istanbul ignore next */
    throw new Error('useUnitSidebarContext() was used in a component without a <UnitSidebarProvider> ancestor.');
  }
  return ctx;
}
