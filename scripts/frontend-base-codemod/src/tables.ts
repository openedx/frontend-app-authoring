/**
 * The lookup tables the rules work from. Keep these in sync with the README.
 */

export const FRONTEND_BASE = '@openedx/frontend-base';
export const PLATFORM_PATTERN = /^@edx\/frontend-platform(?:\/(.*))?$/;
export const AUTHORING_CONFIG_SOURCE = '@src/config';
export const AUTHORING_CONFIG_GETTER = 'getAuthoringConfig';
export const APP_ID_SOURCE = '@src/constants';
export const APP_ID_NAME = 'appId';
/** frontend-base names the rules write into code, beyond the renames in `PLATFORM_NAMES`. */
export const SITE_CONFIG_GETTER = 'getSiteConfig';
export const MERGE_SITE_CONFIG = 'mergeSiteConfig';
export const MERGE_APP_CONFIG = 'mergeAppConfig';

/**
 * Legacy keys with a first-class site config field. This is `SITE_CONFIG_TRANSLATION_MAP` from
 * `frontend-base-compat/src/platform/getConfig.ts`, minus `LOGO_URL` (dropped by the conventions).
 */
export const SITE_CONFIG_KEYS: Record<string, string> = {
  SITE_NAME: 'siteName',
  BASE_URL: 'baseUrl',
  LMS_BASE_URL: 'lmsBaseUrl',
  LOGIN_URL: 'loginUrl',
  LOGOUT_URL: 'logoutUrl',
  STUDIO_BASE_URL: 'cmsBaseUrl',
  ACCESS_TOKEN_COOKIE_NAME: 'accessTokenCookieName',
  LANGUAGE_PREFERENCE_COOKIE_NAME: 'languagePreferenceCookieName',
  USER_INFO_COOKIE_NAME: 'userInfoCookieName',
  CSRF_TOKEN_API_PATH: 'csrfTokenApiPath',
  REFRESH_ACCESS_TOKEN_API_PATH: 'refreshAccessTokenApiPath',
  SEGMENT_KEY: 'segmentKey',
};

/** Keys that stay in Authoring's own app config, read through `getAuthoringConfig()`. */
export const APP_CONFIG_KEYS = new Set([
  'SUPPORT_URL',
  'SUPPORT_EMAIL',
  'STUDIO_SHORT_NAME',
  'COURSE_TEAM_SUPPORT_EMAIL',
  'INVITE_STUDENTS_EMAIL_TO',
  'EXAMS_BASE_URL',
  'BBB_LEARN_MORE_URL',
  'ENABLE_PROGRESS_GRAPH_SETTINGS',
  'ENABLE_OPEN_MANAGED_TEAM_TYPE',
  'ENABLE_ACCESSIBILITY_PAGE',
  'ENABLE_TAGGING_TAXONOMY_PAGES',
  'ENABLE_CERTIFICATE_PAGE',
  'ENABLE_VIDEO_UPLOAD_PAGE_LINK_IN_CONTENT_DROPDOWN',
  'ENABLE_COURSE_IMPORT_IN_LIBRARY',
  'ENABLE_CHECKLIST_QUALITY',
  'ENABLE_UNIT_PAGE_NEW_DESIGN',
  'ENABLE_ASSETS_PAGE',
  'LIBRARY_UNSUPPORTED_BLOCKS',
  'TINYMCE_LICENSE_KEY',
  'TINYMCE_EXTERNAL_PLUGINS',
  'TINYMCE_PLUGIN_OPTIONS',
  'MEILISEARCH_ENABLED',
  'AGREEMENT_GATING',
]);

/**
 * Keys that become route roles later. Until then they are read from the app config, with a marker.
 */
export const ROUTE_ROLE_KEYS: Record<string, string> = {
  ADMIN_CONSOLE_URL: 'resolve the adminConsole route role instead of ADMIN_CONSOLE_URL',
  LEARNING_BASE_URL: 'resolve a Learning course route role instead of LEARNING_BASE_URL',
};

const DROPPED_KEYS = new Set([
  'FAVICON_URL',
  'ENABLE_UNIT_PAGE',
  'ENABLE_NEW_VIDEO_UPLOAD_PAGE',
  'ENABLE_TEAM_TYPE_SETTING',
  'CALCULATOR_HELP_URL',
  'ENABLE_GRADING_METHOD_IN_PROBLEMS',
  'NOTIFICATION_FEEDBACK_URL',
  'TERMS_OF_SERVICE_URL',
  'PRIVACY_POLICY_URL',
  'MARKETING_SITE_BASE_URL',
  'CREDENTIALS_BASE_URL',
  'DISCOVERY_API_BASE_URL',
  'ECOMMERCE_BASE_URL',
  'ORDER_HISTORY_URL',
  'PUBLISHER_BASE_URL',
  'pluginSlots',
]);
const DROPPED_PREFIXES = ['HOTJAR_', 'LOGO_'];

export type KeyClass =
  | { kind: 'site'; field: string; }
  | { kind: 'app'; }
  | { kind: 'role'; marker: string; }
  | { kind: 'publicPath'; }
  | { kind: 'dropped'; }
  | { kind: 'nodeEnv'; }
  | { kind: 'unknown'; };

export function classifyKey(key: string): KeyClass {
  if (key === 'NODE_ENV') {
    return { kind: 'nodeEnv' };
  }
  if (Object.hasOwn(SITE_CONFIG_KEYS, key)) {
    return { kind: 'site', field: SITE_CONFIG_KEYS[key] };
  }
  if (APP_CONFIG_KEYS.has(key)) {
    return { kind: 'app' };
  }
  if (Object.hasOwn(ROUTE_ROLE_KEYS, key)) {
    return { kind: 'role', marker: ROUTE_ROLE_KEYS[key] };
  }
  if (key === 'PUBLIC_PATH') {
    return { kind: 'publicPath' };
  }
  if (DROPPED_KEYS.has(key) || DROPPED_PREFIXES.some((prefix) => key.startsWith(prefix))) {
    return { kind: 'dropped' };
  }
  return { kind: 'unknown' };
}

export const PUBLIC_PATH_MARKER = 'PUBLIC_PATH is gone: build this link as a router path';
export const droppedKeyMarker = (key: string) => `config key ${key} is dropped: remove this read`;
export const unknownKeyMarker = (key: string) => `unknown config key ${key}: add it to the app config or drop it`;

/**
 * Every name `@edx/frontend-platform` exports, per subpath, with its frontend-base name (`null`: none).
 * Generated from the installed `@edx/frontend-platform` type declarations and checked against
 * `@openedx/frontend-base@2.0.0-alpha.24`'s root exports (see `npm run check-imports`).
 */
export const PLATFORM_NAMES: Record<string, Record<string, string | null>> = {
  '': {
    APP_ANALYTICS_INITIALIZED: null,
    APP_AUTH_INITIALIZED: null,
    APP_CONFIG_INITIALIZED: null,
    APP_I18N_INITIALIZED: null,
    APP_INIT_ERROR: null,
    APP_LOGGING_INITIALIZED: null,
    APP_PUBSUB_INITIALIZED: null,
    APP_READY: null,
    APP_TOPIC: null,
    CONFIG_CHANGED: 'CONFIG_CHANGED',
    CONFIG_TOPIC: 'CONFIG_TOPIC',
    ConfigDocument: null,
    auth: 'auth',
    camelCaseObject: 'camelCaseObject',
    convertKeyNames: 'convertKeyNames',
    ensureConfig: null,
    ensureDefinedConfig: null,
    getConfig: null,
    getExternalLinkUrl: 'getExternalLinkUrl',
    getPath: null,
    getQueryParameters: 'getQueryParameters',
    history: null,
    initError: 'initError',
    initialize: null,
    initializeMockApp: 'initializeMockApp',
    mergeConfig: null,
    mockMessages: 'mockMessages',
    modifyObjectKeys: 'modifyObjectKeys',
    parseURL: null,
    publish: 'publish',
    setConfig: null,
    snakeCaseObject: 'snakeCaseObject',
    subscribe: 'subscribe',
    unsubscribe: 'unsubscribe',
  },
  analytics: {
    MockAnalyticsService: 'MockAnalyticsService',
    SegmentAnalyticsService: 'SegmentAnalyticsService',
    configure: 'configureAnalytics',
    getAnalyticsService: 'getAnalyticsService',
    identifyAnonymousUser: 'identifyAnonymousUser',
    identifyAuthenticatedUser: 'identifyAuthenticatedUser',
    resetAnalyticsService: 'resetAnalyticsService',
    sendPageEvent: 'sendPageEvent',
    sendTrackEvent: 'sendTrackEvent',
    sendTrackingLogEvent: 'sendTrackingLogEvent',
  },
  auth: {
    AUTHENTICATED_USER_CHANGED: 'AUTHENTICATED_USER_CHANGED',
    AUTHENTICATED_USER_TOPIC: 'AUTHENTICATED_USER_TOPIC',
    AxiosJwtAuthService: 'AxiosJwtAuthService',
    MockAuthService: 'MockAuthService',
    configure: 'configureAuth',
    ensureAuthenticatedUser: 'ensureAuthenticatedUser',
    fetchAuthenticatedUser: 'fetchAuthenticatedUser',
    getAuthService: 'getAuthService',
    getAuthenticatedHttpClient: 'getAuthenticatedHttpClient',
    getAuthenticatedUser: 'getAuthenticatedUser',
    getHttpClient: 'getHttpClient',
    getLoginRedirectUrl: 'getLoginRedirectUrl',
    getLogoutRedirectUrl: 'getLogoutRedirectUrl',
    hydrateAuthenticatedUser: 'hydrateAuthenticatedUser',
    redirectToLogin: 'redirectToLogin',
    redirectToLogout: 'redirectToLogout',
    setAuthenticatedUser: 'setAuthenticatedUser',
  },
  config: {
    ConfigDocument: null,
    ensureConfig: null,
    getConfig: null,
    getExternalLinkUrl: 'getExternalLinkUrl',
    mergeConfig: null,
    setConfig: null,
  },
  i18n: {
    FormattedDate: 'FormattedDate',
    FormattedMessage: 'FormattedMessage',
    FormattedNumber: 'FormattedNumber',
    FormattedPlural: 'FormattedPlural',
    FormattedRelativeTime: 'FormattedRelativeTime',
    FormattedTime: 'FormattedTime',
    IntlConfig: 'IntlConfig',
    IntlProvider: 'IntlProvider',
    IntlShape: 'IntlShape',
    LOCALE_CHANGED: 'LOCALE_CHANGED',
    LOCALE_TOPIC: 'LOCALE_TOPIC',
    ResolvedIntlConfig: 'ResolvedIntlConfig',
    configure: 'configureI18n',
    createIntl: 'createIntl',
    defineMessages: 'defineMessages',
    getCountryList: null,
    getCountryMessages: null,
    getLanguageList: null,
    getLanguageMessages: null,
    getLocale: 'getLocale',
    getMessages: 'getMessages',
    getPrimaryLanguageSubtag: 'getPrimaryLanguageSubtag',
    handleRtl: 'handleRtl',
    injectIntl: null,
    intlShape: null,
    isRtl: 'isRtl',
    mergeMessages: 'mergeMessages',
    useIntl: 'useIntl',
  },
  logging: {
    MockLoggingService: 'MockLoggingService',
    NewRelicLoggingService: 'NewRelicLoggingService',
    configure: 'configureLogging',
    getLoggingService: 'getLoggingService',
    logError: 'logError',
    logInfo: 'logInfo',
    resetLoggingService: 'resetLoggingService',
  },
  react: {
    AppContext: null,
    AppProvider: 'SiteProvider',
    AuthenticatedPageRoute: 'AuthenticatedPageRoute',
    ErrorBoundary: 'ErrorBoundary',
    ErrorPage: 'ErrorPage',
    LoginRedirect: 'LoginRedirect',
    PageWrap: 'PageWrap',
    useAppEvent: 'useSiteEvent',
  },
  testing: {
    initializeMockApp: 'initializeMockApp',
    mockMessages: 'mockMessages',
  },
  utils: {
    camelCaseObject: 'camelCaseObject',
    convertKeyNames: 'convertKeyNames',
    ensureDefinedConfig: null,
    getPath: null,
    getQueryParameters: 'getQueryParameters',
    modifyObjectKeys: 'modifyObjectKeys',
    parseURL: null,
    snakeCaseObject: 'snakeCaseObject',
  },
};

export type NameMapping = { known: true; target: string | null; } | { known: false; };

/** Looks a legacy name up for a subpath, falling back to the other subpaths for an unknown subpath. */
export function mapPlatformName(subpath: string, name: string): NameMapping {
  const table = PLATFORM_NAMES[subpath];
  if (table) {
    return Object.hasOwn(table, name) ? { known: true, target: table[name] } : { known: false };
  }
  if (name === 'configure') {
    // Each service's `configure` has its own name now, so an unknown subpath leaves it ambiguous.
    return { known: false };
  }
  for (const otherTable of Object.values(PLATFORM_NAMES)) {
    if (Object.hasOwn(otherTable, name)) {
      return { known: true, target: otherTable[name] };
    }
  }
  return { known: false };
}

/** What to tell the owning chunk about a legacy name that has no frontend-base counterpart. */
export function noEquivalentMarker(name: string): string {
  switch (name) {
    case 'history':
      return 'replace the platform\'s history with the router (useNavigate, useLocation)';
    case 'getPath':
      return 'drop getPath(): in-app links are router paths';
    case 'AppContext':
      return 'AppContext is gone: read config with getSiteConfig() or getAuthoringConfig()';
    case 'getConfig':
      return 'getConfig() is gone: read each key with getSiteConfig() or getAuthoringConfig()';
    case 'setConfig':
      return 'setConfig() is gone: use mergeSiteConfig() or mergeAppConfig(appId, ...)';
    case 'mergeConfig':
      return 'mergeConfig() is gone: use mergeSiteConfig() or mergeAppConfig(appId, ...)';
    case 'ensureConfig':
      return 'ensureConfig() is gone: delete this check';
    case 'initialize':
      return 'initialize() from the platform is gone: the shell initializes the site';
    default:
      if (name.startsWith('APP_')) {
        return `${name} is gone: the platform's APP_* events have no frontend-base equivalent`;
      }
      return `${name} from @edx/frontend-platform has no frontend-base equivalent`;
  }
}

/** Packages whose imports are left for a later chunk, with the marker each gets. */
export const MARKER_ONLY_PACKAGES: { pattern: RegExp; marker: string; }[] = [
  { pattern: /^@openedx\/frontend-plugin-framework(\/|$)/, marker: 'port to the Slot API (F8)' },
  { pattern: /^@edx\/frontend-component-header(\/|$)/, marker: 'Studio header/footer is removed (F7)' },
  { pattern: /^@edx\/frontend-component-footer(\/|$)/, marker: 'Studio header/footer is removed (F7)' },
  { pattern: /^@edx\/frontend-enterprise-hotjar(\/|$)/, marker: 'Hotjar support is dropped' },
];

/** The router modules whose `useNavigate`, `Link`, `NavLink`, `Navigate` and `redirect` the in-app-paths rule follows. */
export const ROUTER_MODULES = ['react-router', 'react-router-dom'];
/** Where `getAuthoringPath()` comes from. */
export const AUTHORING_PATHS_SOURCE = '@src/paths';
export const AUTHORING_PATH_HELPER = 'getAuthoringPath';
export const IN_APP_PATH_MARKER = 'in-app path: make sure this goes through getAuthoringPath()';
/** Files the in-app-paths rule leaves alone: the route definitions, and the helper itself. */
export const IN_APP_PATHS_SKIPPED = ['src/routes.tsx', 'src/paths.ts'];

/**
 * Every name the codemod writes into code, with the module it is imported from: what `PLATFORM_NAMES` maps to, the
 * names the other rules add, `getAuthoringConfig`, `appId` and `getAuthoringPath`. The platform-imports rule imports
 * any of these that a file uses without binding it, so an import lost to a merge comes back on the next run.
 *
 * None of them is a global TypeScript knows without an import (the DOM, ESNext, Node and Jest libraries): a unit test
 * holds that. A name listed under two modules would be left out, since there would be no telling which one a file
 * meant.
 */
export const RESTORABLE_IMPORTS: ReadonlyMap<string, string> = (() => {
  const sources = new Map<string, Set<string>>();
  const add = (name: string, source: string) => sources.set(name, (sources.get(name) ?? new Set()).add(source));
  for (const table of Object.values(PLATFORM_NAMES)) {
    for (const target of Object.values(table)) {
      if (target !== null) {
        add(target, FRONTEND_BASE);
      }
    }
  }
  for (const name of [SITE_CONFIG_GETTER, MERGE_SITE_CONFIG, MERGE_APP_CONFIG]) {
    add(name, FRONTEND_BASE);
  }
  add(AUTHORING_CONFIG_GETTER, AUTHORING_CONFIG_SOURCE);
  add(APP_ID_NAME, APP_ID_SOURCE);
  add(AUTHORING_PATH_HELPER, AUTHORING_PATHS_SOURCE);
  return new Map(
    [...sources].filter(([, from]) => from.size === 1).map(([name, from]) => [name, [...from][0]]),
  );
})();

/** Functions whose result is a router path under Authoring's root already. */
export const ROOTED_PATH_HELPERS = [
  'getAuthoringPath',
  // `src/utils.tsx`.
  'getPagePath',
];

/**
 * Values another module builds with `getAuthoringPath()`, by where they are read from: `source` is the hook called, or
 * the context passed to `useContext()`, and `field` the property read from its result.
 */
export const ROOTED_PATH_FIELDS: { source: string; field: string; }[] = [
  // `PagesAndResourcesProvider`.
  { source: 'PagesAndResourcesContext', field: 'path' },
  // `DiscussionsSettings` builds it from the one above.
  { source: 'useDiscussionsContext', field: 'path' },
  // `PagesAndResources`, for the settings panels under it.
  { source: 'useOutletContext', field: 'redirectUrl' },
  // `src/CourseAuthoringContext.tsx`.
  { source: 'useCourseAuthoringContext', field: 'getUnitUrl' },
  // `src/course-unit/course-sequence/hooks.js`.
  { source: 'useSequenceNavigationMetadata', field: 'nextLink' },
  { source: 'useSequenceNavigationMetadata', field: 'previousLink' },
];

/** Paths (relative to the repository root) the codemod never touches: other chunks delete or rebuild them. */
export const SKIPPED_PATHS = [
  'src/index.jsx',
  'src/head/',
  'src/stubs/',
  'src/setupTest.js',
  'src/testUtils.tsx',
  'src/editors/editorTestRender.tsx',
  'src/editors/setupEditorTest.js',
  'src/i18n/',
  'scripts/',
];
export const SKIPPED_SEGMENTS = ['node_modules', 'dist'];
export const SOURCE_EXTENSIONS = ['.js', '.jsx', '.ts', '.tsx'];
