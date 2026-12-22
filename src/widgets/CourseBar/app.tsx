import { type ComponentType, lazy, Suspense } from 'react';
import { type App, type SlotOperation, useIntl, WidgetOperationTypes } from '@openedx/frontend-base';

import { authoringCourseRole, authoringEditorRole, authoringEmbedRole } from '@src/constants';
import { ContextBarLoading } from '@src/generic/context-bar/ContextBarFrame';

import messages from './messages';
import { courseBarMenusSlotId, type CourseBarMenusSlotProps } from './slots/CourseBarMenusSlot';

export const courseBarAppId = 'org.openedx.frontend.app.authoring.courseBar';

export const courseBarWidgetId = 'org.openedx.frontend.widget.authoring.courseBar.v1';
export const courseBarContentMenuWidgetId = 'org.openedx.frontend.widget.authoring.courseBarContentMenu.v1';
export const courseBarSettingsMenuWidgetId = 'org.openedx.frontend.widget.authoring.courseBarSettingsMenu.v1';
export const courseBarToolsMenuWidgetId = 'org.openedx.frontend.widget.authoring.courseBarToolsMenu.v1';

// The shell's slot for bars under its header, outside the header's own widget, so a site that replaces the header
// keeps the bar. The ID is the shell's, and may change (openedx/frontend-base#377).
const shellBarSlotId = 'org.openedx.frontend.slot.header.courseNavigationBar.v1';

// The bar's code loads on first render, in a chunk of its own, so that a site's first load and the tests' module setup
// (which imports this file through `src/slots.tsx`) do not pull in Authoring's data layer and stylesheet.
const loadWidgets = () => import(/* webpackChunkName: "authoring-course-bar" */ './CourseBar');
const CourseBar = lazy(() => loadWidgets().then((module) => ({ default: module.CourseBar })));
const ContentMenu = lazy(() => loadWidgets().then((module) => ({ default: module.CourseBarContentMenuSlot })));
const SettingsMenu = lazy(() => loadWidgets().then((module) => ({ default: module.CourseBarSettingsMenuSlot })));
const ToolsMenu = lazy(() => loadWidgets().then((module) => ({ default: module.CourseBarToolsMenuSlot })));

/** The bar, holding its height while its code loads. */
const LazyCourseBar = () => {
  const intl = useIntl();
  return (
    <Suspense fallback={<ContextBarLoading context="course" label={intl.formatMessage(messages.label)} />}>
      <CourseBar />
    </Suspense>
  );
};

/** A menu widget, loaded lazily. It receives the menus slot's props. */
const lazyMenu = (Menu: ComponentType<CourseBarMenusSlotProps>) => {
  const LazyMenu = ({ courseId }: CourseBarMenusSlotProps) => (
    <Suspense fallback={null}>
      <Menu courseId={courseId} />
    </Suspense>
  );
  return LazyMenu;
};

const slots: SlotOperation[] = [
  {
    slotId: shellBarSlotId,
    id: courseBarWidgetId,
    op: WidgetOperationTypes.APPEND,
    component: LazyCourseBar,
    // On every course page but the full-page editors and the pages legacy Studio loads in iframes, which have no
    // header. The shell hides its header there, but not the bars other apps add under it.
    condition: {
      active: [authoringCourseRole],
      inactive: [authoringEditorRole, authoringEmbedRole],
    },
  },
  {
    slotId: courseBarMenusSlotId,
    id: courseBarContentMenuWidgetId,
    op: WidgetOperationTypes.APPEND,
    component: lazyMenu(ContentMenu),
  },
  {
    slotId: courseBarMenusSlotId,
    id: courseBarSettingsMenuWidgetId,
    op: WidgetOperationTypes.APPEND,
    component: lazyMenu(SettingsMenu),
  },
  {
    slotId: courseBarMenusSlotId,
    id: courseBarToolsMenuWidgetId,
    op: WidgetOperationTypes.APPEND,
    component: lazyMenu(ToolsMenu),
  },
];

/** The course bar: a second row under the shell's header, on course pages, with the course and its menus. */
const app: App = {
  appId: courseBarAppId,
  slots,
};

export default app;
