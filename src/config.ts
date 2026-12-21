import { useMemo } from 'react';
import {
  AppConfig,
  CONFIG_CHANGED,
  getAppConfig,
  getSiteConfig,
  SiteConfig,
  subscribe,
  useAppConfig,
} from '@openedx/frontend-base';

import { appId } from './constants';

/**
 * The app config Authoring reads. `docs/config.md` documents each key, and a test holds the two together.
 *
 * Operators set these through `App.config` in `site.config`, or site-wide through `commonAppConfig`. The LMS's site
 * config API puts legacy `MFE_CONFIG` keys in `commonAppConfig`. `normalizeAuthoringConfig()` normalizes values that
 * arrive as strings.
 *
 * A type alias rather than an interface, so that it is assignable to frontend-base's `AppConfig` (`App.defaultConfig`).
 */
export type AuthoringConfig = {
  SUPPORT_URL: string | null;
  SUPPORT_EMAIL: string | null;
  STUDIO_SHORT_NAME: string;
  COURSE_TEAM_SUPPORT_EMAIL: string | null;
  INVITE_STUDENTS_EMAIL_TO: string | null;
  EXAMS_BASE_URL: string | null;
  BBB_LEARN_MORE_URL: string | null;
  ENABLE_PROGRESS_GRAPH_SETTINGS: boolean;
  ENABLE_OPEN_MANAGED_TEAM_TYPE: boolean;
  ENABLE_ACCESSIBILITY_PAGE: boolean;
  ENABLE_TAGGING_TAXONOMY_PAGES: boolean;
  ENABLE_CERTIFICATE_PAGE: boolean;
  ENABLE_VIDEO_UPLOAD_PAGE_LINK_IN_CONTENT_DROPDOWN: boolean;
  ENABLE_COURSE_IMPORT_IN_LIBRARY: boolean;
  ENABLE_CHECKLIST_QUALITY: boolean;
  ENABLE_UNIT_PAGE_NEW_DESIGN: boolean;
  ENABLE_ASSETS_PAGE: boolean;
  /** Block types that cannot be added to or edited in a library. */
  LIBRARY_UNSUPPORTED_BLOCKS: string[];
  TINYMCE_LICENSE_KEY: string | null;
  /** Plugin name to the URL of its `plugin.min.js`. */
  TINYMCE_EXTERNAL_PLUGINS: Record<string, string> | null;
  /** Extra TinyMCE init options for the external plugins. */
  TINYMCE_PLUGIN_OPTIONS: Record<string, unknown> | null;
  MEILISEARCH_ENABLED: boolean;
  /** Gated feature (an `AgreementGated` value) to the agreement types a user must accept to use it. */
  AGREEMENT_GATING: Record<string, string[]> | null;
  /** @deprecated Transitional: a later chunk replaces it with the `adminConsole` route role. */
  ADMIN_CONSOLE_URL: string | null;
  /** @deprecated Transitional: a later chunk replaces it with Learning's course route roles. */
  LEARNING_BASE_URL: string | null;
};

/** Every key with its default. `normalizeAuthoringConfig()` gives a key that is not set its default from here. */
export const defaultConfig: AuthoringConfig = {
  SUPPORT_URL: null,
  SUPPORT_EMAIL: null,
  STUDIO_SHORT_NAME: 'Studio',
  COURSE_TEAM_SUPPORT_EMAIL: null,
  INVITE_STUDENTS_EMAIL_TO: null,
  EXAMS_BASE_URL: null,
  BBB_LEARN_MORE_URL: null,
  ENABLE_PROGRESS_GRAPH_SETTINGS: false,
  ENABLE_OPEN_MANAGED_TEAM_TYPE: false,
  ENABLE_ACCESSIBILITY_PAGE: false,
  ENABLE_TAGGING_TAXONOMY_PAGES: true,
  ENABLE_CERTIFICATE_PAGE: true,
  ENABLE_VIDEO_UPLOAD_PAGE_LINK_IN_CONTENT_DROPDOWN: false,
  ENABLE_COURSE_IMPORT_IN_LIBRARY: false,
  ENABLE_CHECKLIST_QUALITY: true,
  ENABLE_UNIT_PAGE_NEW_DESIGN: true,
  ENABLE_ASSETS_PAGE: false,
  // "Multi-level" blocks are unsupported in libraries.
  LIBRARY_UNSUPPORTED_BLOCKS: ['conditional', 'step-builder', 'problem-builder', 'library_content', 'itembank'],
  TINYMCE_LICENSE_KEY: null,
  TINYMCE_EXTERNAL_PLUGINS: null,
  TINYMCE_PLUGIN_OPTIONS: null,
  MEILISEARCH_ENABLED: false,
  AGREEMENT_GATING: null,
  ADMIN_CONSOLE_URL: null,
  LEARNING_BASE_URL: null,
};

/**
 * What the app registers as `App.defaultConfig`: `defaultConfig` minus the keys whose default is an array
 * (`LIBRARY_UNSUPPORTED_BLOCKS`). frontend-base merges an operator's config over the registered defaults with lodash
 * `merge`, which merges arrays index by index. An operator's shorter array would then keep the end of the default one.
 * With the key left out, the operator's array is used as it is, and `normalizeAuthoringConfig()` still fills in the
 * default when the key is not set.
 */
export const appDefaultConfig: Partial<AuthoringConfig> = Object.fromEntries(
  Object.entries(defaultConfig).filter(([, value]) => !Array.isArray(value)),
);

const toFlag = (value: unknown, fallback: boolean): boolean => {
  if (value === undefined || value === null) {
    return fallback;
  }
  return value === true || (typeof value === 'string' && value.toLowerCase() === 'true');
};

const toList = (value: unknown, fallback: string[]): string[] => {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string');
  }
  if (typeof value === 'string') {
    return value.split(',').map(item => item.trim()).filter(Boolean);
  }
  return [...fallback];
};

/**
 * Turns resolved app config into an `AuthoringConfig`. Operators and the LMS's site config API may deliver values as
 * strings, so:
 *
 * - a flag that is missing or `null` gets its default. Otherwise it is on for `true` or the string `'true'` in any case
 *   (`'True'`, `'TRUE'`), and off for any other value (`false`, `'false'`, `''`, `'0'`, `1`, ...), whatever its
 *   default;
 * - `LIBRARY_UNSUPPORTED_BLOCKS` is an array, or a comma-separated string (`''` is the empty list). Anything else gets
 *   its default;
 * - any other key that is missing or `null` gets its default.
 *
 * Keys that are not in `AuthoringConfig` are left out.
 */
export function normalizeAuthoringConfig(raw: AppConfig): AuthoringConfig {
  const normalized: Record<string, unknown> = {};
  for (const [key, fallback] of Object.entries(defaultConfig)) {
    const value = raw[key];
    if (typeof fallback === 'boolean') {
      normalized[key] = toFlag(value, fallback);
    } else if (Array.isArray(fallback)) {
      normalized[key] = toList(value, fallback);
    } else {
      normalized[key] = value ?? fallback;
    }
  }
  return normalized as unknown as AuthoringConfig;
}

/**
 * The last config `getAuthoringConfig()` built, and the site config it was built from.
 *
 * The cache is dropped on frontend-base's `CONFIG_CHANGED` event, the same one `useAppConfig()` follows. Every function
 * that changes app or site config publishes it (`mergeAppConfig()`, `addAppConfigs()`, `mergeSiteConfig()`,
 * `setSiteConfig()`). The site config object is also compared, because each change replaces it with a new one. That
 * way, a caller that runs before this module receives the event still sees the change.
 */
let cachedConfig: { siteConfig: SiteConfig; config: AuthoringConfig; } | null = null;
let listeningForChanges = false;

/**
 * Authoring's app config. Usable anywhere: API modules, loaders, and widgets that render outside `Main`.
 *
 * Built once per config change, because render paths call it for every item they render. Callers share one frozen
 * object, so do not change what it holds.
 */
export function getAuthoringConfig(): AuthoringConfig {
  if (!listeningForChanges) {
    subscribe(CONFIG_CHANGED, () => {
      cachedConfig = null;
    });
    listeningForChanges = true;
  }
  const siteConfig = getSiteConfig();
  if (cachedConfig?.siteConfig !== siteConfig) {
    cachedConfig = { siteConfig, config: Object.freeze(normalizeAuthoringConfig(getAppConfig(appId))) };
  }
  return cachedConfig.config;
}

/** Authoring's app config, for components under `Main`. Re-renders when the config changes. */
export function useAuthoringConfig(): AuthoringConfig {
  const appConfig = useAppConfig();
  return useMemo(() => normalizeAuthoringConfig(appConfig), [appConfig]);
}
