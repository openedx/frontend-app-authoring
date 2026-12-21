import { SlotOperation } from '@openedx/frontend-base';

import { courseBarApp } from './widgets/CourseBar';
import { libraryBarApp } from './widgets/LibraryBar';
import { outlineSidebarApp } from './widgets/OutlineSidebar';
import { studioFooterApp } from './widgets/StudioFooter';
import { studioHeaderApp } from './widgets/StudioHeader';
import { unitSidebarApp } from './widgets/UnitSidebar';

// The slot operations Authoring adds to a site by default. The widget apps Authoring inserts by default spread their
// `slots` in here: `...(someWidgetApp.slots ?? [])`.
const slots: SlotOperation[] = [
  ...(studioHeaderApp.slots ?? []),
  ...(courseBarApp.slots ?? []),
  ...(libraryBarApp.slots ?? []),
  ...(studioFooterApp.slots ?? []),
  // Authoring's own slots' default widgets.
  ...(outlineSidebarApp.slots ?? []),
  ...(unitSidebarApp.slots ?? []),
];

export default slots;
