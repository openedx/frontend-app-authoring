import { getSiteConfig, getUrlByRouteRole, SiteConfig } from '@openedx/frontend-base';

import { authoringRole } from './constants';
import { isFullUrl } from './urls';

/** Where `src/routes.tsx` mounts Authoring's root route. */
const defaultRootPath = '/authoring';

/**
 * The root path, and the site config it was found in. Every link calls `getAuthoringRootPath()`, which walks the
 * site's route trees in the site config (`apps[].routes`, `externalRoutes`). frontend-base never changes the site
 * config in place: `mergeSiteConfig()` and `setSiteConfig()` replace it with a new object. So the cached path is valid
 * for as long as the site config is the same object.
 */
let cachedRootPath: { siteConfig: SiteConfig; rootPath: string; } | null = null;

/**
 * The router path of Authoring's root route: `/authoring`, unless a site mounts `authoringRoutes` elsewhere. It is `/`
 * when a site mounts them at its own root (as the test site does). Otherwise it never ends with a slash.
 *
 * This lives outside `src/utils.tsx` so that `src/routes.tsx`, which every page of the site loads, can use it without
 * pulling in everything `src/utils.tsx` imports.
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
 * The router path of an Authoring page, for `navigate()`, `<Link to>` and loader redirects. For example,
 * `getAuthoringPath('/course/course-v1:a+b+c')` is `/authoring/course/course-v1:a+b+c`, and `getAuthoringPath('/')` is
 * the root path itself. A path is taken as relative to the root whether or not it starts with a slash.
 *
 * It is safe to apply more than once. A path that already starts with the root path is returned as it is, and so is a
 * full URL. So a link that takes either an in-app path or a legacy Studio URL can pass anything through it.
 *
 * A plain anchor also needs the router's basename, so pass the result through react-router's `useHref()`.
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
 * The browser path of an Authoring page, including the router's basename. Use it for a full page load
 * (`window.location`) where no router hook is available. A component under the router uses
 * `useHref(getAuthoringPath(path))` instead. A full URL is returned as it is.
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
 * `/container/<unit usage key>`, optionally with a trailing slash and a `#<block usage key>` hash, which is kept.
 * Legacy Studio only redirects such a path to this app's unit page, so linking to the unit page directly stays in the
 * app.
 *
 * Returns `undefined` when `legacyUrl` has any other shape or there is no `courseId`. The caller then links it some
 * other way.
 */
export const getUnitPagePath = (courseId: string | undefined, legacyUrl: string): string | undefined => {
  const [, unitKey, hash = ''] = legacyUrl.match(/^\/container\/([^/?#]+)\/?(#.*)?$/) ?? [];
  if (!courseId || !unitKey) {
    return undefined;
  }
  return getAuthoringPath(`/course/${courseId}/container/${unitKey}${hash}`);
};
