import { useCallback } from 'react';

import { useReturnUrl } from '@src/editors/data/apiHooks';

import { useNavigateTo } from './hooks';

/**
 * Goes back to where an editor was opened from, when whoever opened it gave no way back (the standalone editor route
 * does not): the return URL (`useReturnUrl()`). For a course block that is its unit's page, a page of this app, so
 * through the router. A v1 library's page in legacy Studio loads in full, and so does an empty URL (the page itself)
 * where there is nothing to go back to.
 *
 * Needs the editor context.
 */
export const useEditorReturn = (): () => void => {
  const returnUrl = useReturnUrl();
  const navigateTo = useNavigateTo();
  return useCallback(() => navigateTo(returnUrl), [navigateTo, returnUrl]);
};
