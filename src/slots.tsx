import { SlotOperation } from '@openedx/frontend-base';

import { calculatorCourseApp } from './widgets/CalculatorCourseApp';
import { courseBarApp } from './widgets/CourseBar';
import { datesCourseApp } from './widgets/DatesCourseApp';
import { discussionsCourseApp } from './widgets/DiscussionsCourseApp';
import { edxNotesCourseApp } from './widgets/EdxNotesCourseApp';
import { gamesEditorApp } from './widgets/GamesEditor';
import { libraryBarApp } from './widgets/LibraryBar';
import { liveCourseApp } from './widgets/LiveCourseApp';
import { oraCourseApp } from './widgets/OraCourseApp';
import { outlineSidebarApp } from './widgets/OutlineSidebar';
import { pdfEditorApp } from './widgets/PdfEditor';
import { problemEditorApp } from './widgets/ProblemEditor';
import { proctoringCourseApp } from './widgets/ProctoringCourseApp';
import { progressCourseApp } from './widgets/ProgressCourseApp';
import { studioFooterApp } from './widgets/StudioFooter';
import { studioHeaderApp } from './widgets/StudioHeader';
import { teamsCourseApp } from './widgets/TeamsCourseApp';
import { textEditorApp } from './widgets/TextEditor';
import { unitSidebarApp } from './widgets/UnitSidebar';
import { videoEditorApp } from './widgets/VideoEditor';
import { videoUploadEditorApp } from './widgets/VideoUploadEditor';
import { wikiCourseApp } from './widgets/WikiCourseApp';

/** Authoring's block editors, each an app of its own, which Authoring inserts by default. */
export const xblockEditorApps = [
  textEditorApp,
  problemEditorApp,
  videoEditorApp,
  videoUploadEditorApp,
  pdfEditorApp,
  gamesEditorApp,
];

/**
 * The settings forms of the course apps on the Pages & Resources page. Each is an app of its own, which Authoring
 * inserts by default. The apps for the Learning Assistant and Xpert unit summaries settings are exported from the
 * widgets index, but not inserted. A site whose backend has those course apps adds them itself.
 */
export const courseAppSettingsApps = [
  calculatorCourseApp,
  datesCourseApp,
  discussionsCourseApp,
  edxNotesCourseApp,
  liveCourseApp,
  oraCourseApp,
  proctoringCourseApp,
  progressCourseApp,
  teamsCourseApp,
  wikiCourseApp,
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
  ...courseAppSettingsApps.flatMap((app) => app.slots ?? []),
];

export default slots;
