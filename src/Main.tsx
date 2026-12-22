import { useLayoutEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Outlet } from 'react-router-dom';
import { CurrentAppProvider, getSiteConfig, useIntl } from '@openedx/frontend-base';

import { appId } from './constants';
import { useStudioLoginRedirect } from './generic/studio-login-redirect';
import StudioLoginModal from './generic/studio-login-redirect/StudioLoginModal';
import { ToastProvider } from './generic/toast-context';
import messages from './messages';
import { useAuthoringQueryDefaults } from './queryClient';

import 'react-datepicker/dist/react-datepicker.css';
import './style.scss';

/**
 * Set on `body` while an Authoring page is mounted. The stylesheet stays loaded after the user moves on to another
 * app's page. So the few rules that would otherwise style every element of a kind on the page (`body`'s background,
 * `mark`, breadcrumbs, dropdown menus, alerts, the toast container) only apply under this class. The widgets Authoring
 * renders outside `Main` (the Studio header, the context bars, the footer links) do not set it, so they leave another
 * app's page alone.
 */
export const authoringPageClassName = 'authoring-page';

/**
 * The root route's component: what every Authoring page needs, mounted once for as long as the user stays in
 * Authoring. Nothing goes in `App.providers`, which would wrap every app in the site.
 */
const Main = () => {
  const { formatMessage } = useIntl();

  // Registers Authoring's query defaults (one hour `staleTime`, `retry: shouldRetryQuery`) for its key prefix on the
  // shell's query client. This runs during render, so the pages' queries get them on their first render.
  useAuthoringQueryDefaults();

  // Holds back the Studio requests that fail for lack of a Studio session, and signs in again. It only acts on
  // requests to `cmsBaseUrl`, so the other apps sharing the HTTP client are not affected. It is installed during
  // render, so the pages' first requests go through it.
  useStudioLoginRedirect();

  // A layout effect runs before the first paint, so the page never shows without its background.
  useLayoutEffect(() => {
    document.body.classList.add(authoringPageClassName);
    return () => document.body.classList.remove(authoringPageClassName);
  }, []);

  return (
    <CurrentAppProvider appId={appId}>
      <ToastProvider>
        {/* A fallback: pages set their own title. */}
        <Helmet>
          <title>{formatMessage(messages.pageTitle, { siteName: getSiteConfig().siteName })}</title>
        </Helmet>
        <StudioLoginModal />
        <Outlet />
      </ToastProvider>
    </CurrentAppProvider>
  );
};

export default Main;
