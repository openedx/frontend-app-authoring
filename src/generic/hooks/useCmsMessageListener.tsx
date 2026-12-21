import { useCallback } from 'react';

import { getCmsOrigin, isMessageFrom } from './origins';
import { useEventListener } from './useEventListener';

const noTypes: readonly string[] = [];

/**
 * Listens to `message` events from legacy Studio pages in iframes. `handler` only gets messages from
 * the CMS origin, and messages of `selfTypes` that this page sends to itself (see `isMessageFrom()`).
 */
export const useCmsMessageListener = (
  handler: (event: MessageEvent) => void,
  selfTypes: readonly string[] = noTypes,
) => {
  const listener = useCallback((event: MessageEvent) => {
    if (isMessageFrom(event, getCmsOrigin(), selfTypes)) {
      handler(event);
    }
  }, [handler, selfTypes]);

  useEventListener('message', listener);
};
