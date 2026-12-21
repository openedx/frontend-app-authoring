import type { App } from '@openedx/frontend-base';
import { Info, Plus, Tag } from '@openedx/paragon/icons';

import { lazySidebarPage } from '@src/generic/sidebar/lazySidebarPage';
import { sidebarPageOperations } from '@src/generic/sidebar/pages';

import messages from './pageMessages';

/** Authoring's unit sidebar slot, which the pages are added to. */
const unitSidebarSlotId = 'org.openedx.frontend.slot.authoring.unitSidebar.v1';

export const unitSidebarAppId = 'org.openedx.frontend.app.authoring.unitSidebar';

export const unitSidebarInfoPageWidgetId = 'org.openedx.frontend.widget.authoring.unitSidebarInfoPage.v1';
export const unitSidebarAddPageWidgetId = 'org.openedx.frontend.widget.authoring.unitSidebarAddPage.v1';
export const unitSidebarAlignPageWidgetId = 'org.openedx.frontend.widget.authoring.unitSidebarAlignPage.v1';

/*
 * The pages' code loads on first render, along with the unit route's code. The chunk name matches the unit route's, so
 * both end up in one chunk. Every site loads this file through Authoring's slot operations, so it imports nothing
 * heavy.
 */
const loadPages = () => import(/* webpackChunkName: "authoring-unit" */ './sidebarPages');

const InfoPage = lazySidebarPage(() => loadPages().then((module) => ({ default: module.InfoSidebar })));
const AddPage = lazySidebarPage(() => loadPages().then((module) => ({ default: module.AddSidebar })));
const AlignPage = lazySidebarPage(() => loadPages().then((module) => ({ default: module.UnitAlignSidebar })));

/**
 * The unit sidebar's built-in pages, as widgets in its slot, for the new design of the unit's host page. The host page
 * decides which of them show, and when the Add page is disabled (`UnitSidebarProvider`).
 */
const app: App = {
  appId: unitSidebarAppId,
  slots: sidebarPageOperations(unitSidebarSlotId, [
    {
      id: unitSidebarInfoPageWidgetId,
      component: InfoPage,
      options: { pageKey: 'info', icon: Info, title: messages.sidebarButtonInfo },
    },
    {
      id: unitSidebarAddPageWidgetId,
      component: AddPage,
      options: { pageKey: 'add', icon: Plus, title: messages.sidebarButtonAdd },
    },
    {
      id: unitSidebarAlignPageWidgetId,
      component: AlignPage,
      options: { pageKey: 'align', icon: Tag, title: messages.sidebarButtonAlign },
    },
  ]),
};

export default app;
