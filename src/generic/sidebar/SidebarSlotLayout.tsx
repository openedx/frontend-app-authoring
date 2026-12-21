import { createContext, useContext, type ComponentType } from 'react';
import type { MessageDescriptor } from 'react-intl';
import {
  ErrorBoundary,
  isWidgetOptionsOperation,
  matchesWidgetId,
  useSlotContext,
  useWidgetOperations,
  useIntl,
  useWidgets,
  type WidgetList,
} from '@openedx/frontend-base';
import { Alert } from '@openedx/paragon';

import messages from './messages';

import type { SidebarPageStatus } from './pages';
import { SidebarFrame, type SidebarPageButton } from './Sidebar';

/**
 * What the host page (the route that shows a sidebar slot) tells the slot's layout: which sidebar page is shown,
 * whether the panel is open, and how to change either. The host page provides this context around the slot.
 */
export interface SidebarSlotState {
  /** The key of the page to show. If no page has this key, the first page shows. */
  currentPageKey: string;
  setCurrentPageKey: (pageKey: string) => void;
  isOpen: boolean;
  toggle: () => void;
  /** Which pages the host page hides or disables, by page key. */
  pageStatus?: Partial<Record<string, SidebarPageStatus>>;
}

export const SidebarSlotStateContext = createContext<SidebarSlotState | undefined>(undefined);

export const useSidebarSlotState = (): SidebarSlotState => {
  const state = useContext(SidebarSlotStateContext);
  if (state === undefined) {
    throw new Error('useSidebarSlotState() was used outside a SidebarSlotStateContext provider.');
  }
  return state;
};

/** A page of a sidebar slot: its button, and the ID of the widget that is its content. */
export interface SidebarSlotPage extends SidebarPageButton {
  widgetId: string;
}

const isComponent = (value: unknown): value is ComponentType => (
  typeof value === 'function' || (typeof value === 'object' && value !== null)
);

const isMessage = (value: unknown): value is MessageDescriptor => (
  typeof value === 'object' && value !== null && typeof (value as MessageDescriptor).id === 'string'
);

/**
 * Finds the pages among a sidebar slot's widgets, in slot order. A page is a widget whose options include an icon and a
 * title. Each page gets its status from the host page, and pages the host page hides are left out.
 *
 * Each widget ID counts once. Two operations can add widgets with the same ID, and `widgets.byId()` shows them all in
 * one page, so they get one button.
 */
export const useSidebarSlotPages = (widgets: WidgetList): SidebarSlotPage[] => {
  const { id: slotId } = useSlotContext();
  const operations = useWidgetOperations(slotId);
  const { pageStatus } = useSidebarSlotState();

  const seen = new Set<string>();
  return widgets.identified.flatMap((widget) => {
    if (seen.has(widget.id)) {
      return [];
    }
    seen.add(widget.id);
    // Merged in the order the operations were declared, so a later app can change one option of an earlier app's page.
    const options = operations
      .filter(isWidgetOptionsOperation)
      .filter((operation) => matchesWidgetId(widget, operation.relatedId))
      .reduce<Record<string, unknown>>((merged, operation) => ({ ...merged, ...operation.options }), {});
    const { icon, title, pageKey } = options;
    if (!isComponent(icon) || !isMessage(title)) {
      return [];
    }
    const key = typeof pageKey === 'string' && pageKey !== '' ? pageKey : widget.id;
    const status = pageStatus?.[key];
    if (status?.hidden) {
      return [];
    }
    return [{
      key,
      widgetId: widget.id,
      icon,
      title,
      disabled: status?.disabled,
      tooltip: status?.tooltip,
    }];
  });
};

/** What the panel shows for a page that failed. */
const PageError = () => {
  const intl = useIntl();
  return <Alert variant="danger" className="m-3">{intl.formatMessage(messages.pageError)}</Alert>;
};

/**
 * The default layout of a sidebar slot. It shows a button on the rail for each page, and the selected page in the panel
 * beside it. Pages are the slot's widgets that have page options (`SidebarPageOptions`). The state comes from the host
 * page through `SidebarSlotStateContext`. The layout renders the sidebar column next to the host page's content, or
 * nothing when the slot has no pages.
 */
export const SidebarSlotLayout = () => {
  const widgets = useWidgets();
  const pages = useSidebarSlotPages(widgets);
  const {
    currentPageKey,
    setCurrentPageKey,
    isOpen,
    toggle,
  } = useSidebarSlotState();

  if (pages.length === 0) {
    return null;
  }

  return (
    <div className="sidebar sidebar-layout__aside">
      <SidebarFrame
        pages={pages}
        currentPageKey={currentPageKey}
        setCurrentPageKey={setCurrentPageKey}
        isOpen={isOpen}
        toggle={toggle}
        renderPage={(pageKey) => {
          const page = pages.find(({ key }) => key === pageKey);
          return page ?
            (
              // Keyed by page, so each page gets its own boundary. If a page throws or its code fails to load, only
              // that page fails. The error is logged and the panel shows an alert.
              <ErrorBoundary key={page.key} fallbackComponent={<PageError />}>
                {widgets.byId(page.widgetId)}
              </ErrorBoundary>
            ) :
            null;
        }}
      />
    </div>
  );
};
