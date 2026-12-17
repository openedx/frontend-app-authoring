import { sendTrackEvent } from '@openedx/frontend-base';

import { getAuthoringBrowserPath } from '@src/paths';

/**
 * Loads a page in full: a full URL (legacy Studio's), or an Authoring page by its path, which starts with a slash and
 * is relative to Authoring's root path (`/course/:courseId/editor/...`).
 */
export const navigateTo = (destination: string | URL) => {
  window.location.assign(
    typeof destination === 'string' && destination.startsWith('/') ? getAuthoringBrowserPath(destination) : destination,
  );
};

export const navigateCallback = ({
  returnFunction,
  destination,
  analyticsEvent,
  analytics,
}) =>
(response) => {
  if (process.env.NODE_ENV !== 'development' && analyticsEvent && analytics) {
    sendTrackEvent(analyticsEvent, analytics);
  }
  if (returnFunction) {
    returnFunction()(response);
    return;
  }
  navigateTo(destination);
};

export const nullMethod = () => ({});
