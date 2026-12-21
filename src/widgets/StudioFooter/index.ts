// The Studio footer's public surface, which the package's `@openedx/frontend-app-authoring/widgets` subpath
// re-exports: its app and its IDs. Only light modules: `src/slots.tsx` imports this file, so every site loads it.

export {
  default as studioFooterApp,
  studioFooterAccessibilityWidgetId,
  studioFooterHelpContactWidgetId,
  studioFooterHelpDemoCourseWidgetId,
  studioFooterHelpDocsWidgetId,
  studioFooterLmsWidgetId,
} from './app';
