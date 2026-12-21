import { SlotOperation } from '@openedx/frontend-base';

import { courseBarApp } from './widgets/CourseBar';
import { gamesEditorApp } from './widgets/GamesEditor';
import { libraryBarApp } from './widgets/LibraryBar';
import { outlineSidebarApp } from './widgets/OutlineSidebar';
import { pdfEditorApp } from './widgets/PdfEditor';
import { problemEditorApp } from './widgets/ProblemEditor';
import { studioFooterApp } from './widgets/StudioFooter';
import { studioHeaderApp } from './widgets/StudioHeader';
import { textEditorApp } from './widgets/TextEditor';
import { unitSidebarApp } from './widgets/UnitSidebar';
import { videoEditorApp } from './widgets/VideoEditor';
import { videoUploadEditorApp } from './widgets/VideoUploadEditor';

/** Authoring's block editors, each an app of its own, which Authoring inserts by default. */
export const xblockEditorApps = [
  textEditorApp,
  problemEditorApp,
  videoEditorApp,
  videoUploadEditorApp,
  pdfEditorApp,
  gamesEditorApp,
];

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
  ...xblockEditorApps.flatMap((app) => app.slots ?? []),
];

export default slots;
