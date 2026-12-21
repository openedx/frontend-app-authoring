/* istanbul ignore file */
/**
 * Test helpers for the library pages.
 *
 * The library pages are child routes of `library/:libraryId` in `src/routes.tsx`, under `LibraryLayout`. Rendering
 * `<LibraryLayout />` alone gives a layout with nothing in its `<Outlet />`. `renderLibraryRoutes()` renders the same
 * tree (same paths, same layout, same pages, loaded eagerly instead of lazily) at a given location.
 */
import type { RoleRouteObject } from '@openedx/frontend-base';

import { renderRoutes, type WrapperOptions } from '@src/testUtils';

import LibraryAuthoringPage from './LibraryAuthoringPage';
import LibraryLayout from './LibraryLayout';
import { LibraryBackupPage } from './backup-restore';
import LibraryCollectionPage from './collections/LibraryCollectionPage';
import { CourseImportHomePage } from './import-course';
import { ImportDetailsPage } from './import-course/ImportDetailsPage';
import { ImportStepperPage } from './import-course/stepper/ImportStepperPage';
import { BASE_ROUTE, ROUTES } from './routes';
import { LibrarySectionPage, LibrarySubsectionPage } from './section-subsections';
import { LibraryUnitPage } from './units';

/** A child route's path: `ROUTES` patterns start with a slash, nested route paths do not. */
const child = (route: string) => route.replace(/^\//, '');

/** The `library/:libraryId` subtree of `src/routes.tsx`, with its pages loaded eagerly. */
export const libraryRoutes: RoleRouteObject[] = [
  {
    path: BASE_ROUTE,
    Component: LibraryLayout,
    children: [
      ...[
        ROUTES.HOME,
        ROUTES.COMPONENTS,
        ROUTES.COLLECTIONS,
        ROUTES.UNITS,
        ROUTES.SECTIONS,
        ROUTES.SUBSECTIONS,
      ].map((route) => ({ path: child(route), Component: LibraryAuthoringPage })),
      { path: child(ROUTES.COLLECTION), Component: LibraryCollectionPage },
      { path: child(ROUTES.SECTION), Component: LibrarySectionPage },
      { path: child(ROUTES.SUBSECTION), Component: LibrarySubsectionPage },
      { path: child(ROUTES.UNIT), Component: LibraryUnitPage },
      { path: child(ROUTES.BACKUP), Component: LibraryBackupPage },
      { path: child(ROUTES.IMPORT), Component: CourseImportHomePage },
      { path: child(ROUTES.IMPORT_COURSE), Component: ImportStepperPage },
      { path: child(ROUTES.IMPORT_COURSE_DETAILS), Component: ImportDetailsPage },
    ],
  },
];

/**
 * Renders the library pages at `path`, a location like `/library/lib:org:1/collection/col1` (tests mount Authoring
 * at `/`, so in-app paths are unprefixed). Returns the render result and the `router`: `router.state.location` is
 * where the user is now.
 */
export const renderLibraryRoutes = (path: string, options?: WrapperOptions) => (
  renderRoutes(libraryRoutes, path, options)
);
