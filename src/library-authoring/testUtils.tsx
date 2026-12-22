/* istanbul ignore file */
/**
 * Test helpers for the library pages.
 *
 * The library pages are child routes of `library/:libraryId` in `src/routes.tsx`, under `LibraryLayout`. Rendering
 * `<LibraryLayout />` alone gives a layout with nothing in its `<Outlet />`. `renderLibraryRoutes()` renders that part
 * of `src/routes.tsx` itself (same IDs, paths and roles) at a given location, with its pages loaded eagerly instead of
 * lazily, so that a test sees the page as soon as it renders.
 */
import type { ComponentType } from 'react';
import type { RoleRouteObject } from '@openedx/frontend-base';

import { libraryRoutes } from '@src/routes';
import { renderRoutes, type WrapperOptions } from '@src/testUtils';

import LibraryAuthoringPage from './LibraryAuthoringPage';
import LibraryLayout from './LibraryLayout';
import { LibraryBackupPage } from './backup-restore';
import LibraryCollectionPage from './collections/LibraryCollectionPage';
import { CourseImportHomePage } from './import-course';
import { ImportDetailsPage } from './import-course/ImportDetailsPage';
import { ImportStepperPage } from './import-course/stepper/ImportStepperPage';
import { LibrarySectionPage, LibrarySubsectionPage } from './section-subsections';
import { LibraryUnitPage } from './units';

const libraryRouteId = 'org.openedx.frontend.route.authoring.library';

/** What each lazy route under `library/:libraryId` loads, by route ID. */
const eagerComponents: Record<string, ComponentType> = {
  [libraryRouteId]: LibraryLayout,
  [`${libraryRouteId}.home`]: LibraryAuthoringPage,
  [`${libraryRouteId}.components`]: LibraryAuthoringPage,
  [`${libraryRouteId}.collections`]: LibraryAuthoringPage,
  [`${libraryRouteId}.units`]: LibraryAuthoringPage,
  [`${libraryRouteId}.sections`]: LibraryAuthoringPage,
  [`${libraryRouteId}.subsections`]: LibraryAuthoringPage,
  [`${libraryRouteId}.collection`]: LibraryCollectionPage,
  [`${libraryRouteId}.section`]: LibrarySectionPage,
  [`${libraryRouteId}.subsection`]: LibrarySubsectionPage,
  [`${libraryRouteId}.unit`]: LibraryUnitPage,
  [`${libraryRouteId}.backup`]: LibraryBackupPage,
  [`${libraryRouteId}.import`]: CourseImportHomePage,
  [`${libraryRouteId}.importCourse`]: ImportStepperPage,
  [`${libraryRouteId}.importCourseDetails`]: ImportDetailsPage,
};

/** `routes`, each lazy route given the component it would load. */
const loadEagerly = (routes: RoleRouteObject[]): RoleRouteObject[] =>
  routes.map(({ lazy, children, ...route }) => {
    const Component = lazy && route.id ? eagerComponents[route.id] : undefined;
    if (lazy && !Component) {
      throw new Error(`No eager component for the library route ${route.id}: add it to eagerComponents.`);
    }
    return {
      ...route,
      ...(Component && { Component }),
      ...(children && { children: loadEagerly(children) }),
    } as RoleRouteObject;
  });

/** The `library/:libraryId` subtree of `src/routes.tsx`, with its pages loaded eagerly. */
const eagerLibraryRoutes = loadEagerly(libraryRoutes.filter(({ id }) => id === libraryRouteId));

/**
 * Renders the library pages at `path`, a location like `/library/lib:org:1/collection/col1` (tests mount Authoring
 * at `/`, so in-app paths are unprefixed). Returns the render result and the `router`: `router.state.location` is
 * where the user is now.
 */
export const renderLibraryRoutes = (path: string, options?: WrapperOptions) => (
  renderRoutes(eagerLibraryRoutes, path, options)
);
