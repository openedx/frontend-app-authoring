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

// The shell footer's slots these operations target. The shell shows the top panel as a button that reveals the
// panel's widgets. The link column is the first of the footer's four.
const revealPanelSlotId = 'org.openedx.frontend.slot.footer.desktopTop.v1';
const firstLinkColumnSlotId = 'org.openedx.frontend.slot.footer.desktopCenterLink1.v1';

// The widgets' code loads on first render, in its own chunk. This keeps Authoring's stylesheet out of a site's first
// load, and out of the tests' module setup, which imports this file through `src/slots.tsx`.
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

// Every operation applies only on Studio routes (see `providesStudioRolesId`). A link that depends on config is not
// added at all when the config turns it off, so the slot only holds links that render.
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
  // The accessibility and LMS links, in the first link column. Authoring gives the column no label.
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
