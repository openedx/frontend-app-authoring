import type { ReactNode } from 'react';
import { CurrentAppProvider } from '@openedx/frontend-base';

import { appId } from '@src/constants';
import { useAuthoringQueryDefaults } from '@src/queryClient';

import './style.scss';

/**
 * What an Authoring widget that renders outside `Main` (in the shell's header, say) needs from Authoring: the current
 * app, so `useAppConfig()` reads Authoring's config; Authoring's query defaults on the shell's query client; and
 * Authoring's stylesheet. Every such widget wraps itself in it.
 *
 * Not provided: `Main`'s toasts and Studio sign-in handling. The Studio login interceptor lives with `Main`, so a
 * widget's Studio requests are covered by it only on Authoring's own routes.
 *
 * Load it with the widget, lazily: it imports the stylesheet.
 */
const AuthoringWidgetProviders = ({ children }: { children: ReactNode; }) => {
  // During render, so the widget's queries get the defaults on their first render: see `useAuthoringQueryDefaults()`.
  useAuthoringQueryDefaults();

  return (
    <CurrentAppProvider appId={appId}>
      {children}
    </CurrentAppProvider>
  );
};

export default AuthoringWidgetProviders;
