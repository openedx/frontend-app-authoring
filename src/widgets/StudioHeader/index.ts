// The Studio header's public surface, which the package's `@openedx/frontend-app-authoring/widgets` subpath
// re-exports: its app and its IDs. Only light modules: `src/slots.tsx` imports this file, so every site loads it.

export {
  default as studioHeaderApp,
  studioAdminTabWidgetId,
  studioCoursesTabWidgetId,
  studioLibrariesTabWidgetId,
  studioLogoWidgetId,
  studioMobileAdminTabWidgetId,
  studioMobileCoursesTabWidgetId,
  studioMobileLibrariesTabWidgetId,
  studioMobileLogoWidgetId,
  studioMobileSearchWidgetId,
  studioMobileTaxonomiesTabWidgetId,
  studioSearchWidgetId,
  studioTaxonomiesTabWidgetId,
} from './app';
