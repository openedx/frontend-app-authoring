import { authenticatedLoader, RoleRouteObject } from '@openedx/frontend-base';
import { LoaderFunctionArgs, Outlet, replace } from 'react-router-dom';

import { AuthoringConfig, getAuthoringConfig } from './config';
import {
  authoringCourseRole,
  authoringEditorRole,
  authoringEmbedRole,
  authoringLibraryRole,
  authoringRole,
  authoringTaxonomyRole,
  DECODED_ROUTES,
  studioHomeRole,
  studioLibrariesRole,
  studioTaxonomiesRole,
} from './constants';
import { getAuthoringPath } from './paths';

/*
 * Authoring's whole route tree. Paths, and the names of their params, are the ones legacy Studio, the LMS and the
 * Playwright suite build URLs from: do not change them.
 *
 * Each page is lazy-loaded from a module that imports nothing the page does not need, by a relative path (never
 * `@src/...`, which the package build does not rewrite inside an `import()`). Pages that need providers or props get a
 * small entry module under `src/pages/`.
 */

/** The flags that turn a route off. */
type RouteFlag = {
  [K in Extract<keyof AuthoringConfig, string>]: AuthoringConfig[K] extends boolean ? K : never;
}[Extract<keyof AuthoringConfig, string>];

const notFound = () => {
  throw new Response(null, { status: 404, statusText: 'Not Found' });
};

/*
 * The loaders below only need to run when their route is entered. Running them again on every change of the search
 * params, as react-router does by default, would make each such change wait for them, where it used to apply at once
 * (pages keep state in the search params).
 */
const runOnEntryOnly = () => false;

/** Makes the route not found, so the shell shows its not-found page, while `flag` is off. */
const requireFlag = (flag: RouteFlag): Pick<RoleRouteObject, 'loader' | 'shouldRevalidate'> => ({
  loader: () => {
    if (!getAuthoringConfig()[flag]) {
      notFound();
    }
    return null;
  },
  shouldRevalidate: runOnEntryOnly,
});

/*
 * A page that belongs to the Courses or the Libraries section without being under a course or a library carries the
 * section page's own role, so that the header marks the section's tab current there too. A role resolves to the first
 * route that carries it: the section pages come first, so links by role still go to them.
 */
const homeRoutes: RoleRouteObject[] = [
  {
    id: 'org.openedx.frontend.route.authoring.home',
    path: 'home',
    handle: {
      roles: [
        studioHomeRole,
        // The name the Admin Console links back to Studio home by. It goes once the Admin Console links by
        // `studioHomeRole`.
        'org.openedx.frontend.role.courseAuthoring',
      ],
    },
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-home" */ './studio-home/CoursesPage');
      return { Component: module.default };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.libraries',
    path: 'libraries',
    handle: { roles: [studioLibrariesRole] },
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-home" */ './studio-home/LibrariesPage');
      return { Component: module.default };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.courseRerun',
    path: 'course_rerun/:courseId',
    handle: { roles: [studioHomeRole] },
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-home" */ './course-rerun');
      return { Component: module.default };
    },
  },
];

const lazyLibraryAuthoringPage = async () => {
  const module = await import(/* webpackChunkName: "authoring-library" */ './library-authoring/LibraryAuthoringPage');
  return { Component: module.default };
};

// The library page's tabs: each path is `ROUTES` in `src/library-authoring/routes.ts`, without the leading slash.
const libraryTabRoutes: RoleRouteObject[] = [
  ['home', ':selectedItemId?'],
  ['components', 'components/:selectedItemId?'],
  ['collections', 'collections/:selectedItemId?'],
  ['units', 'units/:selectedItemId?'],
  ['sections', 'sections/:selectedItemId?'],
  ['subsections', 'subsections/:selectedItemId?'],
].map(([name, path]) => ({
  id: `org.openedx.frontend.route.authoring.library.${name}`,
  path,
  lazy: lazyLibraryAuthoringPage,
}));

export const libraryRoutes: RoleRouteObject[] = [
  {
    id: 'org.openedx.frontend.route.authoring.libraryMigration',
    path: 'libraries-v1/migrate',
    handle: { roles: [studioLibrariesRole] },
    async lazy() {
      const module = await import(
        /* webpackChunkName: "authoring-library" */ './legacy-libraries-migration/LegacyLibMigrationPage'
      );
      return { Component: module.LegacyLibMigrationPage };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.libraryCreate',
    path: 'library/create',
    handle: { roles: [studioLibrariesRole] },
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-library" */ './library-authoring/create-library');
      return { Component: module.CreateLibrary };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.library',
    path: 'library/:libraryId',
    handle: { roles: [authoringLibraryRole] },
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-library" */ './library-authoring/LibraryLayout');
      return { Component: module.default };
    },
    children: [
      ...libraryTabRoutes,
      {
        id: 'org.openedx.frontend.route.authoring.library.collection',
        path: 'collection/:collectionId/:selectedItemId?',
        async lazy() {
          const module = await import(
            /* webpackChunkName: "authoring-library" */ './library-authoring/collections/LibraryCollectionPage'
          );
          return { Component: module.default };
        },
      },
      {
        id: 'org.openedx.frontend.route.authoring.library.section',
        path: 'section/:containerId/:selectedItemId?/:index?',
        async lazy() {
          const module = await import(
            /* webpackChunkName: "authoring-library" */ './library-authoring/section-subsections'
          );
          return { Component: module.LibrarySectionPage };
        },
      },
      {
        id: 'org.openedx.frontend.route.authoring.library.subsection',
        path: 'subsection/:containerId/:selectedItemId?/:index?',
        async lazy() {
          const module = await import(
            /* webpackChunkName: "authoring-library" */ './library-authoring/section-subsections'
          );
          return { Component: module.LibrarySubsectionPage };
        },
      },
      {
        id: 'org.openedx.frontend.route.authoring.library.unit',
        path: 'unit/:containerId/:selectedItemId?/:index?',
        async lazy() {
          const module = await import(/* webpackChunkName: "authoring-library" */ './library-authoring/units');
          return { Component: module.LibraryUnitPage };
        },
      },
      {
        id: 'org.openedx.frontend.route.authoring.library.backup',
        path: 'backup',
        async lazy() {
          const module = await import(/* webpackChunkName: "authoring-library" */ './library-authoring/backup-restore');
          return { Component: module.LibraryBackupPage };
        },
      },
      {
        id: 'org.openedx.frontend.route.authoring.library.import',
        path: 'import',
        async lazy() {
          const module = await import(/* webpackChunkName: "authoring-library" */ './library-authoring/import-course');
          return { Component: module.CourseImportHomePage };
        },
      },
      {
        id: 'org.openedx.frontend.route.authoring.library.importCourse',
        path: 'import/courses',
        async lazy() {
          const module = await import(
            /* webpackChunkName: "authoring-library" */ './library-authoring/import-course/stepper/ImportStepperPage'
          );
          return { Component: module.ImportStepperPage };
        },
      },
      {
        id: 'org.openedx.frontend.route.authoring.library.importCourseDetails',
        path: 'import/:courseId/:migrationTaskId',
        async lazy() {
          const module = await import(
            /* webpackChunkName: "authoring-library" */ './library-authoring/import-course/ImportDetailsPage'
          );
          return { Component: module.ImportDetailsPage };
        },
      },
    ],
  },
];

// The pages legacy Studio loads in iframes. They render without the site's header and footer.
const embedRoutes: RoleRouteObject[] = [
  {
    id: 'org.openedx.frontend.route.authoring.componentPicker',
    path: 'component-picker',
    handle: { roles: [authoringEmbedRole] },
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-embed" */ './pages/ComponentPickerPage');
      return { Component: module.ComponentPickerPage };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.componentPickerMultiple',
    path: 'component-picker/multiple',
    handle: { roles: [authoringEmbedRole] },
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-embed" */ './pages/ComponentPickerPage');
      return { Component: module.MultipleComponentPickerPage };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.previewChanges',
    path: 'legacy/preview-changes/:usageKey',
    handle: { roles: [authoringEmbedRole] },
    async lazy() {
      const module = await import(
        /* webpackChunkName: "authoring-embed" */ './library-authoring/legacy-integration/PreviewChangesEmbed'
      );
      return { Component: module.default };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.taggingWidget',
    path: 'tagging/components/widget/:contentId',
    handle: { roles: [authoringEmbedRole] },
    ...requireFlag('ENABLE_TAGGING_TAXONOMY_PAGES'),
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-embed" */ './pages/ContentTagsDrawerPage');
      return { Component: module.ContentTagsDrawerPage };
    },
  },
];

const lazyCourseUnitPage = async () => {
  const module = await import(/* webpackChunkName: "authoring-unit" */ './pages/CourseUnitPage');
  return { Component: module.default };
};

// Pages that need the Pages & Resources permissions: they sit under its access guard. Exported for tests.
export const pagesAndResourcesRoutes: RoleRouteObject[] = [
  {
    id: 'org.openedx.frontend.route.authoring.course.pagesAndResources',
    path: 'pages-and-resources',
    async lazy() {
      const module = await import(
        /* webpackChunkName: "authoring-pages-resources" */ './pages-and-resources/PagesAndResources'
      );
      return { Component: module.default };
    },
    // Panels the page shows over its grid.
    children: [
      {
        id: 'org.openedx.frontend.route.authoring.course.pagesAndResources.editable',
        async lazy() {
          const module = await import(
            /* webpackChunkName: "authoring-pages-resources" */ './pages/PagesAndResourcesPanels'
          );
          return { Component: module.EditablePanels };
        },
        children: [
          // The discussions settings' old addresses. The settings are the `discussion` course app's, on
          // `discussion/settings` like any other's, with the provider being configured in the `provider` search param.
          // `replace()`, not `redirect()`: on a direct load, `redirect()` pushes a history entry, and Back comes back here.
          {
            id: 'org.openedx.frontend.route.authoring.course.pagesAndResources.discussion',
            path: 'discussion',
            element: null,
            loader: ({ params }: LoaderFunctionArgs) => (
              replace(getAuthoringPath(`/course/${params.courseId}/pages-and-resources/discussion/settings`))
            ),
          },
          {
            id: 'org.openedx.frontend.route.authoring.course.pagesAndResources.discussionConfigure',
            path: 'discussion/configure/:providerId',
            element: null,
            loader: ({ params }: LoaderFunctionArgs) => {
              const search = new URLSearchParams({ provider: params.providerId ?? '' });
              return replace(
                getAuthoringPath(`/course/${params.courseId}/pages-and-resources/discussion/settings?${search}`),
              );
            },
          },
          {
            id: 'org.openedx.frontend.route.authoring.course.pagesAndResources.appSettings',
            path: ':appId/settings',
            async lazy() {
              const module = await import(
                /* webpackChunkName: "authoring-pages-resources" */ './pages/PagesAndResourcesPanels'
              );
              return { Component: module.AppSettingsPanel };
            },
          },
        ],
      },
      // Any other path under the page shows the page alone, as it always has.
      {
        id: 'org.openedx.frontend.route.authoring.course.pagesAndResources.other',
        path: '*',
        element: null,
      },
    ],
  },
  {
    id: 'org.openedx.frontend.route.authoring.course.customPages',
    // The page shows its editor at `custom-pages/editor`, with a descendant route of its own.
    path: 'custom-pages/*',
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-pages-resources" */ './custom-pages');
      return { Component: module.default };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.course.textbooks',
    path: 'textbooks',
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-pages-resources" */ './textbooks');
      return { Component: module.Textbooks };
    },
  },
];

const courseRoutes: RoleRouteObject[] = [
  {
    id: 'org.openedx.frontend.route.authoring.course.outline',
    index: true,
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-outline" */ './pages/CourseOutlinePage');
      return { Component: module.default };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.course.updates',
    path: 'course_info',
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-tools" */ './course-updates');
      return { Component: module.CourseUpdates };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.course.libraries',
    path: 'libraries',
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-library" */ './course-libraries/CourseLibraries');
      return { Component: module.CourseLibraries };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.course.files',
    path: 'assets',
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-files" */ './files-and-videos/files-page');
      return { Component: module.default };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.course.videos',
    path: 'videos',
    ...requireFlag('ENABLE_VIDEO_UPLOAD_PAGE_LINK_IN_CONTENT_DROPDOWN'),
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-files" */ './files-and-videos/videos-page');
      return { Component: module.default };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.course.pagesAndResourcesAccess',
    async lazy() {
      const module = await import(
        /* webpackChunkName: "authoring-pages-resources" */ './pages-and-resources/PagesAndResourcesAccess'
      );
      return { Component: module.default };
    },
    children: pagesAndResourcesRoutes,
  },
  {
    id: 'org.openedx.frontend.route.authoring.course.subsection',
    path: 'subsection/:subsectionId',
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-unit" */ './course-unit/SubsectionUnitRedirect');
      return { Component: module.default };
    },
  },
  // `container/:blockId/:sequenceId` and `container/:blockId`.
  ...DECODED_ROUTES.COURSE_UNIT.map((path, index) => ({
    id: `org.openedx.frontend.route.authoring.course.unit${index === 0 ? 'InSequence' : ''}`,
    path: path.replace(/^\//, ''),
    lazy: lazyCourseUnitPage,
  })),
  // The full-page editors render without the site's header and footer. The block editor comes first, so that the
  // editor role resolves to it.
  {
    id: 'org.openedx.frontend.route.authoring.course.editor',
    path: 'editor/:blockType/:blockId?',
    handle: { roles: [authoringEditorRole] },
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-editors" */ './pages/CourseEditorPage');
      return { Component: module.default };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.course.videoSelector',
    path: 'editor/course-videos/:blockId',
    handle: { roles: [authoringEditorRole] },
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-editors" */ './selectors/VideoSelectorContainer');
      return { Component: module.default };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.course.scheduleAndDetails',
    path: 'settings/details',
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-settings" */ './schedule-and-details');
      return { Component: module.default };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.course.grading',
    path: 'settings/grading',
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-settings" */ './grading-settings');
      return { Component: module.GradingSettings };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.course.team',
    path: 'course_team',
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-settings" */ './course-team/CourseTeam');
      return { Component: module.default };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.course.groupConfigurations',
    path: 'group_configurations',
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-settings" */ './group-configurations');
      return { Component: module.default };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.course.advancedSettings',
    path: 'settings/advanced',
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-settings" */ './advanced-settings');
      return { Component: module.AdvancedSettings };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.course.import',
    path: 'import',
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-tools" */ './pages/ImportPage');
      return { Component: module.default };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.course.export',
    path: 'export',
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-tools" */ './pages/ExportPage');
      return { Component: module.default };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.course.optimizer',
    path: 'optimizer',
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-tools" */ './optimizer-page/CourseOptimizerPage');
      return { Component: module.default };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.course.checklists',
    path: 'checklists',
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-tools" */ './course-checklist');
      return { Component: module.default };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.course.certificates',
    path: 'certificates',
    ...requireFlag('ENABLE_CERTIFICATE_PAGE'),
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-settings" */ './pages/CertificatesPage');
      return { Component: module.default };
    },
  },
  {
    id: 'org.openedx.frontend.route.authoring.course.proctoredExamSettings',
    path: 'proctored-exam-settings',
    element: null,
    // `replace()`, not `redirect()`: on a direct load, `redirect()` pushes a history entry, and Back comes back here.
    loader: ({ params }: LoaderFunctionArgs) => (
      replace(getAuthoringPath(`/course/${params.courseId}/pages-and-resources`))
    ),
  },
];

const taxonomyRoutes: RoleRouteObject[] = [
  {
    id: 'org.openedx.frontend.route.authoring.taxonomies',
    path: 'taxonomies',
    handle: { roles: [studioTaxonomiesRole] },
    ...requireFlag('ENABLE_TAGGING_TAXONOMY_PAGES'),
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-taxonomy" */ './taxonomy/TaxonomyLayout');
      return { Component: module.TaxonomyLayout };
    },
    children: [
      {
        id: 'org.openedx.frontend.route.authoring.taxonomies.list',
        index: true,
        async lazy() {
          const module = await import(/* webpackChunkName: "authoring-taxonomy" */ './taxonomy/TaxonomyListPage');
          return { Component: module.TaxonomyListPage };
        },
      },
    ],
  },
  {
    // A layout of its own, as it has always been: `taxonomy` alone shows the layout with no page in it.
    id: 'org.openedx.frontend.route.authoring.taxonomyLayout',
    path: 'taxonomy',
    ...requireFlag('ENABLE_TAGGING_TAXONOMY_PAGES'),
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-taxonomy" */ './taxonomy/TaxonomyLayout');
      return { Component: module.TaxonomyLayout };
    },
    children: [
      {
        id: 'org.openedx.frontend.route.authoring.taxonomy',
        path: ':taxonomyId',
        handle: { roles: [authoringTaxonomyRole] },
        element: <Outlet />,
        children: [
          {
            id: 'org.openedx.frontend.route.authoring.taxonomy.detail',
            index: true,
            async lazy() {
              const module = await import(
                /* webpackChunkName: "authoring-taxonomy" */ './taxonomy/taxonomy-detail/TaxonomyDetailPage'
              );
              return { Component: module.default };
            },
          },
          {
            id: 'org.openedx.frontend.route.authoring.taxonomy.competencies',
            path: 'competencies',
            async lazy() {
              const module = await import(
                /* webpackChunkName: "authoring-taxonomy" */ './taxonomy/competency-management/CompetencyManagementPage'
              );
              return { Component: module.default };
            },
          },
        ],
      },
    ],
  },
];

const routes: RoleRouteObject[] = [
  {
    id: 'org.openedx.frontend.route.authoring.main',
    path: 'authoring',
    handle: { roles: [authoringRole] },
    loader: authenticatedLoader,
    shouldRevalidate: runOnEntryOnly,
    async lazy() {
      const module = await import(/* webpackChunkName: "authoring-main" */ './Main');
      return { Component: module.default };
    },
    children: [
      ...homeRoutes,
      ...libraryRoutes,
      ...embedRoutes,
      {
        id: 'org.openedx.frontend.route.authoring.course',
        path: 'course/:courseId',
        handle: { roles: [authoringCourseRole] },
        async lazy() {
          const module = await import(/* webpackChunkName: "authoring-course" */ './pages/CourseLayout');
          return { Component: module.default };
        },
        children: courseRoutes,
      },
      {
        // Studio's accessibility policy, for all of Studio: no section of its own, so no header tab is current.
        id: 'org.openedx.frontend.route.authoring.accessibility',
        path: 'accessibility',
        ...requireFlag('ENABLE_ACCESSIBILITY_PAGE'),
        async lazy() {
          const module = await import(/* webpackChunkName: "authoring-tools" */ './accessibility-page');
          return { Component: module.default };
        },
      },
      ...taxonomyRoutes,
      // Authoring has no page of its own at its root: the shell shows its not-found page, as it does for any path
      // Authoring does not have.
      {
        id: 'org.openedx.frontend.route.authoring.root',
        index: true,
        element: null,
        loader: notFound,
      },
    ],
  },
];

export default routes;
