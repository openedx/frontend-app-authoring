import { SlotOperation } from '@openedx/frontend-base';

import { courseBarApp } from './widgets/CourseBar';
import { libraryBarApp } from './widgets/LibraryBar';
import { studioFooterApp } from './widgets/StudioFooter';
import { studioHeaderApp } from './widgets/StudioHeader';

// The slot operations Authoring adds to a site by default. The widget apps Authoring inserts by default spread their
// `slots` in here: `...(someWidgetApp.slots ?? [])`.
const slots: SlotOperation[] = [
  ...(studioHeaderApp.slots ?? []),
  ...(courseBarApp.slots ?? []),
  ...(libraryBarApp.slots ?? []),
  ...(studioFooterApp.slots ?? []),
];

export default slots;
