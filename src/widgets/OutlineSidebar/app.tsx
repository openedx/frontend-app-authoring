import type { App } from '@openedx/frontend-base';
import {
  HelpOutline,
  Info,
  Plus,
  Tag,
} from '@openedx/paragon/icons';

import { lazySidebarPage } from '@src/generic/sidebar/lazySidebarPage';
import { sidebarPageOperations } from '@src/generic/sidebar/pages';

import messages from './pageMessages';

/** Authoring's outline sidebar slot, which the pages are added to. */
const outlineSidebarSlotId = 'org.openedx.frontend.slot.authoring.outlineSidebar.v1';

export const outlineSidebarAppId = 'org.openedx.frontend.app.authoring.outlineSidebar';

export const outlineSidebarInfoPageWidgetId = 'org.openedx.frontend.widget.authoring.outlineSidebarInfoPage.v1';
export const outlineSidebarAddPageWidgetId = 'org.openedx.frontend.widget.authoring.outlineSidebarAddPage.v1';
export const outlineSidebarAlignPageWidgetId = 'org.openedx.frontend.widget.authoring.outlineSidebarAlignPage.v1';
export const outlineSidebarHelpPageWidgetId = 'org.openedx.frontend.widget.authoring.outlineSidebarHelpPage.v1';

/*
 * The pages' code loads on first render, along with the outline route's code. The chunk name matches the outline
 * route's, so both end up in one chunk. Every site loads this file through Authoring's slot operations, so it imports
 * nothing heavy.
 */
const loadPages = () => import(/* webpackChunkName: "authoring-outline" */ './sidebarPages');

const InfoPage = lazySidebarPage(() => loadPages().then((module) => ({ default: module.InfoSidebar })));
const AddPage = lazySidebarPage(() => loadPages().then((module) => ({ default: module.AddSidebar })));
const AlignPage = lazySidebarPage(() => loadPages().then((module) => ({ default: module.OutlineAlignSidebar })));
const HelpPage = lazySidebarPage(() => loadPages().then((module) => ({ default: module.OutlineHelpSidebar })));

/**
 * The outline sidebar's built-in pages, as widgets in its slot. The outline's host page decides which of them show
 * (`OutlineSidebarProvider`). The Add page shows only to users who can edit the course, and the Align page only when
 * taxonomies are on.
 */
const app: App = {
  appId: outlineSidebarAppId,
  slots: sidebarPageOperations(outlineSidebarSlotId, [
    {
      id: outlineSidebarInfoPageWidgetId,
      component: InfoPage,
      options: { pageKey: 'info', icon: Info, title: messages.sidebarButtonInfo },
    },
    {
      id: outlineSidebarAddPageWidgetId,
      component: AddPage,
      options: { pageKey: 'add', icon: Plus, title: messages.sidebarButtonAdd },
    },
    {
      id: outlineSidebarAlignPageWidgetId,
      component: AlignPage,
      options: { pageKey: 'align', icon: Tag, title: messages.sidebarButtonAlign },
    },
    {
      id: outlineSidebarHelpPageWidgetId,
      component: HelpPage,
      options: { pageKey: 'help', icon: HelpOutline, title: messages.sidebarButtonHelp },
    },
  ]),
};

export default app;
