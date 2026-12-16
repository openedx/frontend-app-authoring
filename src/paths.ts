import { getUrlByRouteRole } from '@openedx/frontend-base';

import { authoringRole } from './constants';

/** Where `src/routes.tsx` mounts Authoring's root route. */
const defaultRootPath = '/authoring';

/**
 * The router path of Authoring's root route: `/authoring`, unless a site mounts `authoringRoutes` elsewhere.
 *
 * Kept out of `src/utils.tsx`, so that `src/routes.tsx`, which every page of the site loads, can use it without
 * pulling in what that module imports.
 */
export const getAuthoringRootPath = (): string => getUrlByRouteRole(authoringRole) ?? defaultRootPath;

/**
 * The router path of an Authoring page, for `navigate()`, `<Link to>` and loader redirects:
 * `getAuthoringPath('/course/course-v1:a+b+c')` is `/authoring/course/course-v1:a+b+c`. A path that already starts
 * with the root path is returned as it is.
 *
 * A plain anchor needs the router's basename too: pass the result through react-router's `useHref()`.
 */
export const getAuthoringPath = (path: string): string => {
  const rootPath = getAuthoringRootPath();
  if (path === rootPath || path.startsWith(`${rootPath}/`) || path.startsWith(`${rootPath}?`)) {
    return path;
  }
  return `${rootPath}${path.startsWith('/') ? '' : '/'}${path}`;
};
