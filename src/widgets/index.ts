// The package's `@openedx/frontend-app-authoring/widgets` subpath. It re-exports each widget's public surface, which is
// the widget's own `index.ts`. Each widget is a directory of its own, and can be taken out of the package along with
// its line below. A site without tree shaking loads every widget's index through this file. So each index exports only
// from modules that do not import the widget's own code, which keeps importing them cheap.

export * from './CalculatorCourseApp';
export * from './CourseBar';
export * from './DatesCourseApp';
export * from './DiscussionsCourseApp';
export * from './EdxNotesCourseApp';
export * from './GamesEditor';
export * from './LearningAssistantCourseApp';
export * from './LibraryBar';
export * from './LiveCourseApp';
export * from './OraCourseApp';
export * from './OutlineSidebar';
export * from './PdfEditor';
export * from './ProblemEditor';
export * from './ProctoringCourseApp';
export * from './ProgressCourseApp';
export * from './StudioFooter';
export * from './StudioHeader';
export * from './TeamsCourseApp';
export * from './TextEditor';
export * from './UnitSidebar';
export * from './VideoEditor';
export * from './VideoUploadEditor';
export * from './WikiCourseApp';
export * from './XpertUnitSummaryCourseApp';
