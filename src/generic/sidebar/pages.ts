/*
 * Types and slot operations for sidebar pages, the widgets of a sidebar slot. This file holds nothing else because the
 * apps that register a sidebar's default pages load with every site, and they should import as little as possible.
 */
import type { ComponentType } from 'react';
import type { MessageDescriptor } from 'react-intl';
import { type SlotOperation, WidgetOperationTypes } from '@openedx/frontend-base';

/**
 * The options of a widget in a sidebar slot, set with a widget options operation on the widget's ID. A widget with an
 * `icon` and a `title` is a sidebar page. It gets a button on the rail, and the panel shows it while that button is
 * selected. The sidebar's layout leaves out any other widget.
 */
export interface SidebarPageOptions {
  /** The page's button. */
  icon: ComponentType;
  /** The page's name: the button's label, and the page's entry in the panel's menu. */
  title: MessageDescriptor;
  /**
   * The page's short name, used in the host page's URL (`?sidebar=info`) and by code that opens the page. The host page
   * is the route that shows the sidebar. Defaults to the widget's ID.
   */
  pageKey?: string;
}

/**
 * How the host page shows one sidebar page, on top of that page's own options. The host page can leave the page out,
 * or show it disabled with a tooltip that says why. Stored by page key in `SidebarSlotState.pageStatus`.
 */
export interface SidebarPageStatus {
  hidden?: boolean;
  disabled?: boolean;
  tooltip?: MessageDescriptor;
}

/** A page a sidebar slot shows by default: its widget's ID, its component, and its options. */
export interface SidebarPageDefinition {
  id: string;
  // A page receives the slot's props, whatever they are.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: ComponentType<any>;
  options: SidebarPageOptions;
}

/** Builds the operations that add these pages to a sidebar slot, in order: an append and an options operation each. */
export const sidebarPageOperations = (slotId: string, pages: SidebarPageDefinition[]): SlotOperation[] => (
  pages.flatMap(({ id, component, options }): SlotOperation[] => [
    {
      slotId,
      id,
      op: WidgetOperationTypes.APPEND,
      component,
    },
    {
      slotId,
      op: WidgetOperationTypes.OPTIONS,
      relatedId: id,
      options: { ...options },
    },
  ])
);
