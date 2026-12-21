import { getSiteConfig } from '@openedx/frontend-base';

/**
 * The origin (scheme, host and port) of `url`. A relative URL resolves against the page's own address.
 */
export const getUrlOrigin = (url: string): string => new URL(url, window.location.href).origin;

/**
 * The origin of legacy Studio (the CMS), which serves the pages this app shows in iframes.
 *
 * In a frontend-base site this is not the page's own origin, because the site serves this app and
 * the CMS is served elsewhere. It is read on each call, so it follows the site config.
 */
export const getCmsOrigin = (): string => {
  const { cmsBaseUrl } = getSiteConfig();
  if (!cmsBaseUrl) {
    // Otherwise `getUrlOrigin()` would quietly return the page's own origin instead.
    throw new Error('The site config has no cmsBaseUrl, which Authoring needs.');
  }
  return getUrlOrigin(cmsBaseUrl);
};

/**
 * Whether a `message` event comes from `origin`, or is one of `selfTypes` sent by this page to itself.
 *
 * Any other window can post a message to this one, so handlers only act on the origin they expect.
 * This page also sends itself a few types, to reuse a handler. Only this page's own code can send a
 * message whose `source` is this window, so the types in `selfTypes` are accepted from this window.
 * Any other type from this window is ignored.
 */
export const isMessageFrom = (
  event: MessageEvent,
  origin: string,
  selfTypes: readonly string[] = [],
): boolean => (
  event.origin === origin
  || (event.source === window && selfTypes.includes(event.data?.type))
);
