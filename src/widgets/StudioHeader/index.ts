// The Studio header's public exports: its app and its IDs. The package's `@openedx/frontend-app-authoring/widgets`
// subpath re-exports them. `src/slots.tsx` imports this file, so every site loads it: keep its imports small.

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
