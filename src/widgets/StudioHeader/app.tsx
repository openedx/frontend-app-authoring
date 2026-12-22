import { type ComponentType, lazy, Suspense } from 'react';
import { type App, helpButtonSlotOperation, type SlotOperation, WidgetOperationTypes } from '@openedx/frontend-base';

import { appId, authoringRole } from '@src/constants';
import { isStudioRoute } from '@src/provides';

import type { StudioTabWidgetProps } from './StudioTabs';

export const studioHeaderAppId = 'org.openedx.frontend.app.authoring.studioHeader';

export const studioLogoWidgetId = 'org.openedx.frontend.widget.authoring.studioLogo.v1';
export const studioMobileLogoWidgetId = 'org.openedx.frontend.widget.authoring.studioMobileLogo.v1';
export const studioCoursesTabWidgetId = 'org.openedx.frontend.widget.authoring.studioCoursesTab.v1';
export const studioLibrariesTabWidgetId = 'org.openedx.frontend.widget.authoring.studioLibrariesTab.v1';
export const studioTaxonomiesTabWidgetId = 'org.openedx.frontend.widget.authoring.studioTaxonomiesTab.v1';
export const studioAdminTabWidgetId = 'org.openedx.frontend.widget.authoring.studioAdminTab.v1';
export const studioMobileCoursesTabWidgetId = 'org.openedx.frontend.widget.authoring.studioMobileCoursesTab.v1';
export const studioMobileLibrariesTabWidgetId = 'org.openedx.frontend.widget.authoring.studioMobileLibrariesTab.v1';
export const studioMobileTaxonomiesTabWidgetId = 'org.openedx.frontend.widget.authoring.studioMobileTaxonomiesTab.v1';
export const studioMobileAdminTabWidgetId = 'org.openedx.frontend.widget.authoring.studioMobileAdminTab.v1';
export const studioSearchWidgetId = 'org.openedx.frontend.widget.authoring.studioSearch.v1';
export const studioMobileSearchWidgetId = 'org.openedx.frontend.widget.authoring.studioMobileSearch.v1';

// The shell header's slots and widgets these operations target.
const desktopLeftSlotId = 'org.openedx.frontend.slot.header.desktopLeft.v1';
const mobileCenterSlotId = 'org.openedx.frontend.slot.header.mobileCenter.v1';
const primaryLinksSlotId = 'org.openedx.frontend.slot.header.primaryLinks.v1';
// The shell's mobile layout renders this one in its menu, and not the primary links.
const mobileMenuLinksSlotId = 'org.openedx.frontend.slot.header.mobileMenuLinks.v1';
// The right side of the header, where the icon buttons go: the secondary links are a row of text links.
const desktopRightSlotId = 'org.openedx.frontend.slot.header.desktopRight.v1';
const mobileRightSlotId = 'org.openedx.frontend.slot.header.mobileRight.v1';
const shellDesktopSecondaryLinksWidgetId = 'org.openedx.frontend.widget.header.desktopSecondaryLinks.v1';
const shellDesktopLogoWidgetId = 'org.openedx.frontend.widget.header.desktopLogo.v1';
const shellMobileLogoWidgetId = 'org.openedx.frontend.widget.header.mobileLogo.v1';

// The widgets' code loads on first render, in a chunk of its own, so that a site's first load and the tests' module
// setup (which imports this file through `src/slots.tsx`) do not pull in Authoring's data layer and stylesheet.
const loadWidgets = () => import(/* webpackChunkName: "authoring-studio-header" */ './StudioTabs');
const StudioLogoWidget = lazy(() => loadWidgets().then((module) => ({ default: module.StudioLogoWidget })));
const CoursesTab = lazy(() => loadWidgets().then((module) => ({ default: module.CoursesTab })));
const LibrariesTab = lazy(() => loadWidgets().then((module) => ({ default: module.LibrariesTab })));
const TaxonomiesTab = lazy(() => loadWidgets().then((module) => ({ default: module.TaxonomiesTab })));
const AdminTab = lazy(() => loadWidgets().then((module) => ({ default: module.AdminTab })));
// The search button joins the same chunk. The search modal is a chunk of its own, loaded on first open.
const SearchButton = lazy(() => (
  import(/* webpackChunkName: "authoring-studio-header" */ './search/SearchButton')
    .then((module) => ({ default: module.SearchButton }))
));

const LazyStudioLogo = () => (
  <Suspense fallback={null}>
    <StudioLogoWidget />
  </Suspense>
);

/** A tab widget, desktop and mobile, loaded lazily. */
const lazyTab = (Tab: ComponentType<StudioTabWidgetProps>, mobile: boolean) => {
  const LazyTab = () => (
    <Suspense fallback={null}>
      <Tab mobile={mobile} />
    </Suspense>
  );
  return LazyTab;
};

/** The search button, desktop or mobile, loaded lazily. */
const lazySearchButton = (mobile: boolean) => {
  const LazySearchButton = () => (
    <Suspense fallback={null}>
      <SearchButton mobile={mobile} />
    </Suspense>
  );
  return LazySearchButton;
};

// Every operation but the help button's shows only where the Studio chrome does: see `providesStudioRolesId`.
const condition = { callback: isStudioRoute };

const tabs: [desktopId: string, mobileId: string, Tab: ComponentType<StudioTabWidgetProps>][] = [
  [studioCoursesTabWidgetId, studioMobileCoursesTabWidgetId, CoursesTab],
  [studioLibrariesTabWidgetId, studioMobileLibrariesTabWidgetId, LibrariesTab],
  [studioTaxonomiesTabWidgetId, studioMobileTaxonomiesTabWidgetId, TaxonomiesTab],
  [studioAdminTabWidgetId, studioMobileAdminTabWidgetId, AdminTab],
];

const slots: SlotOperation[] = [
  {
    slotId: desktopLeftSlotId,
    id: studioLogoWidgetId,
    op: WidgetOperationTypes.REPLACE,
    relatedId: shellDesktopLogoWidgetId,
    component: LazyStudioLogo,
    condition,
  },
  {
    slotId: mobileCenterSlotId,
    id: studioMobileLogoWidgetId,
    op: WidgetOperationTypes.REPLACE,
    relatedId: shellMobileLogoWidgetId,
    component: LazyStudioLogo,
    condition,
  },
  ...tabs.map(([id, , Tab]): SlotOperation => ({
    slotId: primaryLinksSlotId,
    id,
    op: WidgetOperationTypes.APPEND,
    component: lazyTab(Tab, false),
    condition,
  })),
  ...tabs.map(([, id, Tab]): SlotOperation => ({
    slotId: mobileMenuLinksSlotId,
    id,
    op: WidgetOperationTypes.APPEND,
    component: lazyTab(Tab, true),
    condition,
  })),
  {
    slotId: desktopRightSlotId,
    id: studioSearchWidgetId,
    // Before the secondary links and the user menu.
    op: WidgetOperationTypes.INSERT_BEFORE,
    relatedId: shellDesktopSecondaryLinksWidgetId,
    component: lazySearchButton(false),
    condition,
  },
  {
    slotId: mobileRightSlotId,
    id: studioMobileSearchWidgetId,
    // Before the user menu, as on desktop.
    op: WidgetOperationTypes.PREPEND,
    component: lazySearchButton(true),
    condition,
  },
  // The shell's help button, linking to Authoring's `SUPPORT_URL`. Its condition is the shell's own (Authoring's
  // routes): every app that has a help button adds it under the same widget ID, so another app that joins the Studio
  // chrome shows its own.
  helpButtonSlotOperation({ appId, role: authoringRole }),
];

/** The Studio header: the shell's header with Studio's logo, tabs, search and help button, on every Studio route. */
const app: App = {
  appId: studioHeaderAppId,
  slots,
};

export default app;
