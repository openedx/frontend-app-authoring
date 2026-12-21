// The package's `@openedx/frontend-app-authoring/widgets` subpath: every widget's public surface, which is its own
// `index.ts`. Each widget is a directory of its own here, and can be taken out of the package with its line below.
// Every widget's index holds only light modules, since a site without tree shaking loads all of them through this file.

export * from './CourseBar';
export * from './LibraryBar';
export * from './OutlineSidebar';
export * from './StudioFooter';
export * from './StudioHeader';
export * from './UnitSidebar';
