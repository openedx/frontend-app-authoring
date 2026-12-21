import React, {
  createContext,
  MutableRefObject,
  useRef,
  useCallback,
  useMemo,
  ReactNode,
} from 'react';
import { logError } from '@openedx/frontend-base';

import { getCmsOrigin } from '@src/generic/hooks/origins';

export interface IframeContextType {
  iframeRef: MutableRefObject<HTMLIFrameElement | null>;
  setIframeRef: (ref: MutableRefObject<HTMLIFrameElement | null>) => void;
  /**
   * Posts `{ type: messageType, payload }` to the iframe, which must be a legacy Studio page, or to
   * `consumerWindow` when given. Pass this page's own `window` to reach its own message handlers.
   */
  sendMessageToIframe: (messageType: string, payload: unknown, consumerWindow?: Window | null) => void;
}

export const IframeContext = createContext<IframeContextType | undefined>(undefined);

export const IframeProvider: React.FC<{ children: ReactNode; }> = ({ children }) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const setIframeRef = useCallback((ref: MutableRefObject<HTMLIFrameElement | null>) => {
    iframeRef.current = ref.current;
  }, []);

  const sendMessageToIframe = useCallback((messageType: string, payload: any, consumerWindow?: Window | null) => {
    const iframeWindow = iframeRef?.current?.contentWindow;
    const targetWindow = consumerWindow || iframeWindow;
    if (targetWindow) {
      try {
        // Every frame this app sends messages to is a legacy Studio page. The browser drops a message
        // whose target no longer shows a page from that origin. A message to this page's own window
        // stays at this page's origin.
        const targetOrigin = targetWindow === window ? window.location.origin : getCmsOrigin();
        targetWindow.postMessage({ type: messageType, payload }, targetOrigin);
      } catch (error) {
        logError('Failed to send message to iframe:', error);
      }
    } else {
      logError('Iframe is not accessible or loaded yet.');
    }
  }, [iframeRef]);

  const value = useMemo(() => ({
    iframeRef,
    setIframeRef,
    sendMessageToIframe,
  }), [setIframeRef, sendMessageToIframe]);

  return (
    <IframeContext.Provider value={value}>
      {children}
    </IframeContext.Provider>
  );
};
