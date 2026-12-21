/*
 * What a sidebar slot's widgets are: its pages. Kept apart from the components, with nothing but types and the slot
 * operations, so that the apps registering default pages (which load with every site) import nothing more.
 */
import type { ComponentType } from 'react';
import type { MessageDescriptor } from 'react-intl';
import { type SlotOperation, WidgetOperationTypes } from '@openedx/frontend-base';

/**
 * The options of a widget in a sidebar slot, set with a widget options operation on its ID. A widget with an `icon` and
 * a `title` is a page of the sidebar: it gets a button, and the panel shows it while its button is selected. The
 * sidebar's layout leaves out any other widget.
 */
export interface SidebarPageOptions {
  /** The page's button. */
  icon: ComponentType;
  /** The page's name: the button's label, and the page's entry in the panel's menu. */
  title: MessageDescriptor;
  /**
   * The short name the page goes by in the page's address (`?sidebar=info`) and in the code that opens it. Defaults to
   * the widget's ID.
   */
  pageKey?: string;
}

/**
 * How the page hosting a sidebar shows one of its pages, beyond the page's own options: the page can be left out, or
 * shown but not selectable, with a tooltip to say why. Keyed by page key, in `SidebarSlotState.pageStatus`.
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

/** The operations that add pages to a sidebar slot, in order: for each, the widget and its options. */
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
