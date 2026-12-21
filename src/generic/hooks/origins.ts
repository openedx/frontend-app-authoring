import { getSiteConfig } from '@openedx/frontend-base';

/**
 * The origin (scheme, host and port) of `url`. A relative URL resolves against the page's own address.
 */
export const getUrlOrigin = (url: string): string => new URL(url, window.location.href).origin;

/**
 * The origin of legacy Studio (the CMS), which serves the pages this app shows in iframes.
 *
 * In a frontend-base site it is not the page's own origin: the site serves this app, and the CMS
 * lives elsewhere. Read when called, so it follows the site config.
 */
export const getCmsOrigin = (): string => {
  const { cmsBaseUrl } = getSiteConfig();
  if (!cmsBaseUrl) {
    // Without it, the page's own origin would stand in for the CMS's.
    throw new Error('The site config has no cmsBaseUrl, which Authoring needs.');
  }
  return getUrlOrigin(cmsBaseUrl);
};

/**
 * Whether a `message` event comes from `origin`, or is one of `selfTypes` sent by this page to itself.
 *
 * Anything in another window can post a message to this one, so a handler acts only on messages
 * from the origin it expects. A few message types are also sent by this page's own code, to reuse
 * a handler (`window.postMessage()`, or a dispatched `MessageEvent` with `source: window`): their
 * source is this very window, which only this page's own code can be. Those types are listed, by
 * the listener, in `selfTypes`; any other type from this window is ignored.
 */
export const isMessageFrom = (
  event: MessageEvent,
  origin: string,
  selfTypes: readonly string[] = [],
): boolean => (
  event.origin === origin
  || (event.source === window && selfTypes.includes(event.data?.type))
);
