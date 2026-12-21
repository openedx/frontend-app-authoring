import { EnvironmentTypes, SiteConfig } from '@openedx/frontend-base';

import { authoringRole } from './src/constants';

// The values below are the ones `.env.test` and `src/setupTest.js` set before the move to frontend-base, so that tests
// keep their expectations.
const siteConfig: SiteConfig = {
  siteId: 'authoring-test-site',
  siteName: 'edX',
  baseUrl: 'http://localhost:2001',
  lmsBaseUrl: 'http://localhost:18000',
  cmsBaseUrl: 'http://localhost:18010',
  loginUrl: 'http://localhost:18000/login',
  logoutUrl: 'http://localhost:18000/logout',

  // Not `EnvironmentTypes.TEST` alone, so that a test mocking `@openedx/frontend-base` still loads this file.
  environment: EnvironmentTypes?.TEST ?? 'test',
  apps: [{
    appId: 'org.openedx.frontend.app.authoring',
    // Authoring's root route at the site's root, where `src/routes.tsx` mounts it at `/authoring`. In-app paths
    // follow the root route (`getAuthoringPath()` in `src/paths.ts`), so in tests they come out unprefixed
    // (`/course/...`), which is what tests mount pages at and assert on. A test of the real route tree puts the real
    // app in the site config instead: see `src/routes.test.tsx`.
    routes: [{ path: '/', handle: { roles: [authoringRole] } }],
    config: {
      BBB_LEARN_MORE_URL: '',
      COURSE_TEAM_SUPPORT_EMAIL: 'support@example.com',
      ENABLE_ASSETS_PAGE: false,
      ENABLE_CERTIFICATE_PAGE: true,
      ENABLE_CHECKLIST_QUALITY: true,
      ENABLE_COURSE_IMPORT_IN_LIBRARY: true,
      ENABLE_PROGRESS_GRAPH_SETTINGS: false,
      ENABLE_TAGGING_TAXONOMY_PAGES: true,
      ENABLE_UNIT_PAGE_NEW_DESIGN: true,
      ENABLE_VIDEO_UPLOAD_PAGE_LINK_IN_CONTENT_DROPDOWN: true,
      EXAMS_BASE_URL: null,
      INVITE_STUDENTS_EMAIL_TO: 'someone@domain.com',
      // "Multi-level" blocks are unsupported in libraries
      LIBRARY_UNSUPPORTED_BLOCKS: ['conditional', 'step-builder', 'problem-builder', 'library_content', 'itembank'],
      STUDIO_SHORT_NAME: 'Studio',
      SUPPORT_EMAIL: 'support@example.com',
      SUPPORT_URL: 'https://support.edx.org',
    },
  }],
};

export default siteConfig;
