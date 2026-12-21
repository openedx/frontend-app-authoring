import { type ComponentType, lazy, Suspense } from 'react';
import {
  type App,
  FormattedMessage,
  getSiteConfig,
  LayoutOperationTypes,
  type SlotOperation,
  WidgetOperationTypes,
} from '@openedx/frontend-base';

import { getAuthoringConfig } from '@src/config';
import { isStudioRoute } from '@src/provides';

import messages from './messages';

export const studioFooterAppId = 'org.openedx.frontend.app.authoring.studioFooter';

export const studioFooterHelpDocsWidgetId = 'org.openedx.frontend.widget.authoring.studioFooterHelpDocs.v1';
export const studioFooterHelpDemoCourseWidgetId = 'org.openedx.frontend.widget.authoring.studioFooterHelpDemoCourse.v1';
export const studioFooterHelpContactWidgetId = 'org.openedx.frontend.widget.authoring.studioFooterHelpContact.v1';
export const studioFooterAccessibilityWidgetId = 'org.openedx.frontend.widget.authoring.studioFooterAccessibility.v1';
export const studioFooterLmsWidgetId = 'org.openedx.frontend.widget.authoring.studioFooterLms.v1';

// The shell footer's slots these operations target: the panel at its top, which the shell lays out as a button that
// reveals the widgets in it, and the first of its four link columns.
const revealPanelSlotId = 'org.openedx.frontend.slot.footer.desktopTop.v1';
const firstLinkColumnSlotId = 'org.openedx.frontend.slot.footer.desktopCenterLink1.v1';

// The widgets' code loads on first render, in a chunk of its own, so that a site's first load and the tests' module
// setup (which imports this file through `src/slots.tsx`) do not pull in Authoring's stylesheet.
const loadWidgets = () => import(/* webpackChunkName: "authoring-studio-footer" */ './StudioFooterLinks');
type WidgetName = 'EducatorsDocsLink' | 'DemoCourseLink' | 'ContactUsLink' | 'AccessibilityLink' | 'LmsLink';

/** A widget, loaded lazily. */
const lazyWidget = (name: WidgetName): ComponentType => {
  const Widget = lazy(() => loadWidgets().then((module) => ({ default: module[name] })));
  const LazyWidget = () => (
    <Suspense fallback={null}>
      <Widget />
    </Suspense>
  );
  return LazyWidget;
};

// Every operation shows only where the Studio chrome does: see `providesStudioRolesId`. Links that depend on config
// are not added at all where it leaves them out, so the slot holds only links that render.
const condition = { callback: isStudioRoute };
const conditionAnd = (holds: () => boolean) => ({ callback: () => isStudioRoute() && holds() });

const slots: SlotOperation[] = [
  // The help panel. The shell draws its button with this label, and only when the panel has widgets.
  {
    slotId: revealPanelSlotId,
    op: LayoutOperationTypes.OPTIONS,
    options: { label: <FormattedMessage {...messages.helpToggle} /> },
    condition,
  },
  {
    slotId: revealPanelSlotId,
    id: studioFooterHelpDocsWidgetId,
    op: WidgetOperationTypes.APPEND,
    component: lazyWidget('EducatorsDocsLink'),
    condition,
  },
  {
    slotId: revealPanelSlotId,
    id: studioFooterHelpDemoCourseWidgetId,
    op: WidgetOperationTypes.APPEND,
    component: lazyWidget('DemoCourseLink'),
    condition,
  },
  {
    slotId: revealPanelSlotId,
    id: studioFooterHelpContactWidgetId,
    op: WidgetOperationTypes.APPEND,
    component: lazyWidget('ContactUsLink'),
    condition: conditionAnd(() => Boolean(getAuthoringConfig().SUPPORT_EMAIL)),
  },
  // The links the legacy Studio footer had in its bottom row, with no column label of Authoring's.
  {
    slotId: firstLinkColumnSlotId,
    id: studioFooterAccessibilityWidgetId,
    op: WidgetOperationTypes.APPEND,
    component: lazyWidget('AccessibilityLink'),
    condition: conditionAnd(() => getAuthoringConfig().ENABLE_ACCESSIBILITY_PAGE),
  },
  {
    slotId: firstLinkColumnSlotId,
    id: studioFooterLmsWidgetId,
    op: WidgetOperationTypes.APPEND,
    component: lazyWidget('LmsLink'),
    condition: conditionAnd(() => Boolean(getSiteConfig().lmsBaseUrl)),
  },
];

/** The Studio footer: the shell's footer with Studio's help panel and links, on every Studio route. */
const app: App = {
  appId: studioFooterAppId,
  slots,
};

export default app;
