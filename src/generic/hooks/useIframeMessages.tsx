import { useEffect } from 'react';

import { isMessageFrom } from './origins';

const noTypes: readonly string[] = [];

/**
 * Hook for managing and handling messages received by the iframe.
 *
 * Handlers only get messages from `origin`, and messages of `selfTypes` that this page posts to
 * itself (see `isMessageFrom()`).
 *
 * @param {Record<string, (payload: any) => void>} messageHandlers -
 * A mapping of message types to their corresponding handler functions.
 * @param {string} origin - The origin the messages are expected from, such as `getCmsOrigin()`.
 * @param {readonly string[]} [selfTypes] - The message types this page also posts to itself.
 */
export const useIframeMessages = (
  messageHandlers: Record<string, (payload: any) => void>,
  origin: string,
  selfTypes: readonly string[] = noTypes,
) => {
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!isMessageFrom(event, origin, selfTypes)) {
        return;
      }
      const { type, payload } = event.data || {};
      if (Object.prototype.hasOwnProperty.call(messageHandlers, type)) {
        messageHandlers[type](payload);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [messageHandlers, origin, selfTypes]);
};
