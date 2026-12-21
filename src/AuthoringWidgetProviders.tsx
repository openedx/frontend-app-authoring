import type { ReactNode } from 'react';
import { CurrentAppProvider } from '@openedx/frontend-base';

import { appId } from '@src/constants';
import { useAuthoringQueryDefaults } from '@src/queryClient';

import './style.scss';

/**
 * What an Authoring widget that renders outside `Main` (in the shell's header, say) needs from Authoring. Every such
 * widget wraps itself in it. It provides:
 *
 * - the current app, so `useAppConfig()` reads Authoring's config;
 * - Authoring's query defaults on the shell's query client;
 * - Authoring's stylesheet.
 *
 * It does not provide `Main`'s toasts or Studio sign-in handling. The Studio login interceptor is installed by `Main`,
 * so it covers a widget's Studio requests only on Authoring's own routes.
 *
 * Load it lazily, together with the widget, because it imports the stylesheet.
 */
const AuthoringWidgetProviders = ({ children }: { children: ReactNode; }) => {
  // Runs during render, so the widget's queries get the defaults on their first render (see
  // `useAuthoringQueryDefaults()`).
  useAuthoringQueryDefaults();

  return (
    <CurrentAppProvider appId={appId}>
      {children}
    </CurrentAppProvider>
  );
};

export default AuthoringWidgetProviders;
