import { type ComponentType, lazy, Suspense } from 'react';
import { type App, type SlotOperation, useIntl, WidgetOperationTypes } from '@openedx/frontend-base';

import { authoringEditorRole, authoringEmbedRole, authoringLibraryRole } from '@src/constants';
import { ContextBarLoading } from '@src/generic/context-bar/ContextBarFrame';

import messages from './messages';
import { libraryBarMenusSlotId, type LibraryBarMenusSlotProps } from './slots/LibraryBarMenusSlot';

export const libraryBarAppId = 'org.openedx.frontend.app.authoring.libraryBar';

export const libraryBarWidgetId = 'org.openedx.frontend.widget.authoring.libraryBar.v1';
export const libraryBarSettingsMenuWidgetId = 'org.openedx.frontend.widget.authoring.libraryBarSettingsMenu.v1';
export const libraryBarToolsMenuWidgetId = 'org.openedx.frontend.widget.authoring.libraryBarToolsMenu.v1';

// The shell's slot for bars under its header. It sits outside the header widget, so a site that replaces the header
// still keeps the bar. The shell owns this ID, and it may change (openedx/frontend-base#377).
const shellBarSlotId = 'org.openedx.frontend.slot.header.courseNavigationBar.v1';

// The bar's code loads on first render, in its own chunk. This keeps Authoring's data layer and stylesheet out of a
// site's first load, and out of the tests' module setup, which imports this file through `src/slots.tsx`.
const loadWidgets = () => import(/* webpackChunkName: "authoring-library-bar" */ './LibraryBar');
const LibraryBar = lazy(() => loadWidgets().then((module) => ({ default: module.LibraryBar })));
const SettingsMenu = lazy(() => loadWidgets().then((module) => ({ default: module.LibraryBarSettingsMenuSlot })));
const ToolsMenu = lazy(() => loadWidgets().then((module) => ({ default: module.LibraryBarToolsMenuSlot })));

/** The bar, holding its height while its code loads. */
const LazyLibraryBar = () => {
  const intl = useIntl();
  return (
    <Suspense fallback={<ContextBarLoading context="library" label={intl.formatMessage(messages.label)} />}>
      <LibraryBar />
    </Suspense>
  );
};

/** A menu widget, loaded lazily. It receives the menus slot's props. */
const lazyMenu = (Menu: ComponentType<LibraryBarMenusSlotProps>) => {
  const LazyMenu = ({ libraryId }: LibraryBarMenusSlotProps) => (
    <Suspense fallback={null}>
      <Menu libraryId={libraryId} />
    </Suspense>
  );
  return LazyMenu;
};

const slots: SlotOperation[] = [
  {
    slotId: shellBarSlotId,
    id: libraryBarWidgetId,
    op: WidgetOperationTypes.APPEND,
    component: LazyLibraryBar,
    // On every library page except the full-page editors and the pages legacy Studio loads in iframes. Those pages
    // have no header. The shell hides its header there, but not the bars other apps add under it. The component
    // pickers are among the iframe pages: they show a library, but are not under `library/:libraryId`.
    condition: {
      active: [authoringLibraryRole],
      inactive: [authoringEditorRole, authoringEmbedRole],
    },
  },
  {
    slotId: libraryBarMenusSlotId,
    id: libraryBarSettingsMenuWidgetId,
    op: WidgetOperationTypes.APPEND,
    component: lazyMenu(SettingsMenu),
  },
  {
    slotId: libraryBarMenusSlotId,
    id: libraryBarToolsMenuWidgetId,
    op: WidgetOperationTypes.APPEND,
    component: lazyMenu(ToolsMenu),
  },
];

/** The library bar: a second row under the shell's header, on library pages, with the library and its menus. */
const app: App = {
  appId: libraryBarAppId,
  slots,
};

export default app;
