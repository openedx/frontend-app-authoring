// The package's `@openedx/frontend-app-authoring/widgets` subpath: every widget's public surface, which is its own
// `index.ts`. Each widget is a directory of its own here, and can be taken out of the package with its line below.
// Every widget's index holds only light modules, since a site without tree shaking loads all of them through this file.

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
