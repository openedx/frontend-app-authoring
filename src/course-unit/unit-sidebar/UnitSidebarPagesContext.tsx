import { createContext, useContext, useMemo } from 'react';
import { Info, Plus, Tag } from '@openedx/paragon/icons';
import type { SidebarPage } from '@src/generic/sidebar';

import { InfoSidebar } from './unit-info/InfoSidebar';

import { AddSidebar } from './AddSidebar';
import { UnitAlignSidebar } from './UnitAlignSidebar';
import { useUnitSidebarContext } from './UnitSidebarContext';
import messages from './messages';
import { getAuthoringConfig } from '@src/config';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';

export type UnitSidebarPages = {
  info: SidebarPage;
  add?: SidebarPage;
  align?: SidebarPage;
};

const getUnitSidebarPages = (readOnly: boolean, disableAdd: boolean, canEditCourseContent: boolean) => {
  const showAlignSidebar = getAuthoringConfig().ENABLE_TAGGING_TAXONOMY_PAGES;

  return {
    info: {
      component: InfoSidebar,
      icon: Info,
      title: messages.sidebarButtonInfo,
    },
    ...(!readOnly && canEditCourseContent && {
      add: {
        component: AddSidebar,
        icon: Plus,
        title: messages.sidebarButtonAdd,
        disabled: disableAdd,
        tooltip: disableAdd ? messages.sidebarDisabledAddTooltip : undefined,
      },
    }),
    ...(showAlignSidebar && {
      align: {
        component: UnitAlignSidebar,
        icon: Tag,
        title: messages.sidebarButtonAlign,
      },
    }),
  };
};

/**
 * Context for the Unit Sidebar Pages.
 *
 * This could be used in plugins to add new pages to the sidebar: a layout that replaces the unit sidebar slot's
 * layout provides a changed copy of the pages around the slot's widgets.
 *
 * @example
 *
 * ```tsx
 * export function UnitOutlineSidebarLayout() {
 *   const widgets = useWidgets();
 *   const { blockId, courseId } = useSlotContext() as CourseAuthoringUnitSidebarSlotProps;
 *   const sidebarPages = useUnitSidebarPagesContext();
 *   const AnalyticsPage = useCallback(
 *     () => <UnitOutlineAspectsPage blockId={blockId} courseId={courseId} />,
 *     [blockId, courseId],
 *   );
 *
 *   const overridedPages = useMemo(() => ({
 *     ...sidebarPages,
 *     analytics: {
 *       component: AnalyticsPage,
 *       icon: AutoGraph,
 *       title: messages.analyticsLabel,
 *     },
 *   }), [sidebarPages, AnalyticsPage]);
 *
 *   return (
 *     <UnitSidebarPagesContext.Provider value={overridedPages}>
 *       {widgets}
 *     </UnitSidebarPagesContext.Provider>
 *   );
 * }
 * ```
 *
 * See `src/slots/CourseAuthoringUnitSidebarSlot/README.md`.
 */
export const UnitSidebarPagesContext = createContext<UnitSidebarPages | undefined>(undefined);

type UnitSidebarPagesProviderProps = {
  children: React.ReactNode;
};

export const UnitSidebarPagesProvider = ({ children }: UnitSidebarPagesProviderProps) => {
  const {
    readOnly,
    selectedComponentId,
    currentItemCategory,
  } = useUnitSidebarContext();

  const { canEditCourseContent } = useCourseAuthoringContext();

  const hasComponentSelected = selectedComponentId !== undefined;
  const isSplitTest = currentItemCategory === 'split_test';
  const disableAdd = hasComponentSelected || isSplitTest;

  const sidebarPages = useMemo(
    () => getUnitSidebarPages(readOnly, disableAdd, canEditCourseContent),
    [readOnly, disableAdd, canEditCourseContent],
  );

  return (
    <UnitSidebarPagesContext.Provider value={sidebarPages}>
      {children}
    </UnitSidebarPagesContext.Provider>
  );
};

export const useUnitSidebarPagesContext = (): UnitSidebarPages => {
  const ctx = useContext(UnitSidebarPagesContext);
  if (ctx === undefined) { throw new Error('useUnitSidebarPages must be used within an UnitSidebarPagesProvider'); }
  return ctx;
};
