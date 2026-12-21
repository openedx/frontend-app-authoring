import { getSiteConfig } from '@openedx/frontend-base';

/** A URL with a scheme (`https:`, `mailto:`) or a protocol-relative one (`//host/...`): not a path. */
export const isFullUrl = (url: string): boolean => /^([a-z][a-z\d+.-]*:|\/\/)/i.test(url);

/**
 * The CMS's base URL (`cmsBaseUrl`), without trailing slashes, so that `${getCmsBaseUrl()}/path` never doubles one.
 * A path in the base URL (`https://example.com/studio`) is kept. Returns `''` when the site config has none.
 */
export const getCmsBaseUrl = (): string => (getSiteConfig().cmsBaseUrl ?? '').replace(/\/+$/, '');

/** The LMS's base URL (`lmsBaseUrl`), on the same terms as `getCmsBaseUrl()`. */
export const getLmsBaseUrl = (): string => (getSiteConfig().lmsBaseUrl ?? '').replace(/\/+$/, '');

/**
 * A full URL on the CMS, for a root-relative path the backend gives (`/export_output/...`, a thumbnail) or one the code
 * builds (`api/...`). The path is taken as relative to the CMS's base URL whether or not it starts with a slash. So a
 * path in the base URL is kept, and a trailing slash on it changes nothing. A full URL (say, one the backend gives for
 * storage elsewhere) is returned as it is.
 */
export const getCmsUrl = (path: string): string => (
  isFullUrl(path) ? path : `${getCmsBaseUrl()}/${path.replace(/^\/+/, '')}`
);
