import { useCallback } from 'react';

import { useReturnUrl } from '@src/editors/data/apiHooks';

import { useNavigateTo } from './hooks';

/**
 * Goes back to where an editor was opened from, for when whoever opened it gave no way back (as on the standalone
 * editor route). The destination is the return URL (`useReturnUrl()`). For a course block, that is its unit's page in
 * this app, opened through the router. A v1 library's page in legacy Studio gets a full page load. So does an empty URL
 * (which reloads the current page) when there is nothing to go back to.
 *
 * Needs the editor context.
 */
export const useEditorReturn = (): () => void => {
  const returnUrl = useReturnUrl();
  const navigateTo = useNavigateTo();
  return useCallback(() => navigateTo(returnUrl), [navigateTo, returnUrl]);
};
