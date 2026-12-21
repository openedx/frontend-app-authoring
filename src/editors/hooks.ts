import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { sendTrackEvent } from '@openedx/frontend-base';

import { getAuthoringBrowserPath, getAuthoringPath } from '@src/paths';

/**
 * Loads a page with a full page load. The destination is either a full URL (a legacy Studio page), or the path of an
 * Authoring page. Such a path starts with a slash and is relative to Authoring's root path
 * (`/course/:courseId/editor/...`).
 *
 * For an Authoring page, prefer `useNavigateTo()`, which stays in the client.
 */
export const navigateTo = (destination: string | URL) => {
  window.location.assign(
    typeof destination === 'string' && destination.startsWith('/') ? getAuthoringBrowserPath(destination) : destination,
  );
};

/**
 * The router-aware version of `navigateTo`. An Authoring page, given by its path (a string starting with a slash,
 * relative to Authoring's root path), opens through the router. Anything else, such as a legacy Studio URL, gets a
 * full page load, as with `navigateTo`.
 *
 * With `replace`, the destination takes the place of the current page in the history, as `window.location.replace()`
 * does for a full load.
 */
export const useNavigateTo = () => {
  const navigate = useNavigate();
  return useCallback((destination: string | URL, { replace = false }: { replace?: boolean; } = {}) => {
    if (typeof destination === 'string' && destination.startsWith('/')) {
      if (replace) {
        navigate(getAuthoringPath(destination), { replace });
      } else {
        navigate(getAuthoringPath(destination));
      }
      return;
    }
    if (replace) {
      window.location.replace(destination);
      return;
    }
    navigateTo(destination);
  }, [navigate]);
};

/** Sends one of the editors' analytics events (`data/constants/analyticsEvt`), except in development. */
export const sendEditorEvent = (event: string, analytics: Record<string, unknown>) => {
  if (process.env.NODE_ENV !== 'development') {
    sendTrackEvent(event, analytics);
  }
};

export const nullMethod = () => ({});
