import { getSiteConfig, getUrlByRouteRole, SiteConfig } from '@openedx/frontend-base';

import { authoringRole } from './constants';
import { isFullUrl } from './urls';

/** Where `src/routes.tsx` mounts Authoring's root route. */
const defaultRootPath = '/authoring';

/**
 * The root path, and the site config it was found in. Every link calls `getAuthoringRootPath()`, which walks the
 * site's route trees. Those are in the site config (`apps[].routes`, `externalRoutes`), which frontend-base never
 * changes in place: `mergeSiteConfig()` and `setSiteConfig()` put a new object in its place. So the path holds for as
 * long as the site config is the same object.
 */
let cachedRootPath: { siteConfig: SiteConfig; rootPath: string; } | null = null;

/**
 * The router path of Authoring's root route: `/authoring`, unless a site mounts `authoringRoutes` elsewhere. It is `/`
 * where a site mounts them at its own root (the test site does), and never ends with a slash otherwise.
 *
 * Kept out of `src/utils.tsx`, so that `src/routes.tsx`, which every page of the site loads, can use it without
 * pulling in what that module imports.
 */
export const getAuthoringRootPath = (): string => {
  const siteConfig = getSiteConfig();
  if (cachedRootPath?.siteConfig !== siteConfig) {
    const rootPath = getUrlByRouteRole(authoringRole) ?? defaultRootPath;
    cachedRootPath = { siteConfig, rootPath: rootPath.length > 1 ? rootPath.replace(/\/+$/, '') : rootPath };
  }
  return cachedRootPath.rootPath;
};

/**
 * The router path of an Authoring page, for `navigate()`, `<Link to>` and loader redirects:
 * `getAuthoringPath('/course/course-v1:a+b+c')` is `/authoring/course/course-v1:a+b+c`, and `getAuthoringPath('/')` is
 * the root path itself. A path is taken as relative to the root whether or not it starts with a slash.
 *
 * It can be applied more than once: a path that already starts with the root path is returned as it is, and so is a
 * full URL, so a link that takes either (an in-app path, or a legacy Studio URL) can pass anything through it.
 *
 * A plain anchor needs the router's basename too: pass the result through react-router's `useHref()`.
 */
export const getAuthoringPath = (path: string): string => {
  if (isFullUrl(path)) {
    return path;
  }
  const rootPath = getAuthoringRootPath();
  const base = rootPath === '/' ? '' : rootPath;
  if (base !== '' && (path === base || ['/', '?', '#'].some((next) => path.startsWith(`${base}${next}`)))) {
    return path;
  }
  const inApp = path.replace(/^\/+/, '');
  if (inApp === '') {
    return rootPath;
  }
  if (inApp.startsWith('?') || inApp.startsWith('#')) {
    return `${rootPath}${inApp}`;
  }
  return `${base}/${inApp}`;
};

/**
 * The browser path of an Authoring page, with the router's basename: for a full page load (`window.location`) where no
 * router hook is at hand. A component under the router uses `useHref(getAuthoringPath(path))` instead. A full URL is
 * returned as it is.
 */
export const getAuthoringBrowserPath = (path: string): string => {
  if (isFullUrl(path)) {
    return path;
  }
  const basename = (getSiteConfig().basename ?? '').replace(/\/+$/, '');
  return `${basename}${getAuthoringPath(path)}`;
};

/**
 * The router path of a course's unit page, for a legacy Studio unit path the backend gives:
 * `/container/<unit usage key>`, optionally with a trailing slash and a `#<block usage key>` hash, which is kept. Legacy
 * Studio only redirects such a path to this app's unit page, so linking there directly stays in the app.
 *
 * It is `undefined` when `legacyUrl` is anything else or there is no `courseId`, and the caller links it some other way.
 */
export const getUnitPagePath = (courseId: string | undefined, legacyUrl: string): string | undefined => {
  const [, unitKey, hash = ''] = legacyUrl.match(/^\/container\/([^/?#]+)\/?(#.*)?$/) ?? [];
  if (!courseId || !unitKey) {
    return undefined;
  }
  return getAuthoringPath(`/course/${courseId}/container/${unitKey}${hash}`);
};
