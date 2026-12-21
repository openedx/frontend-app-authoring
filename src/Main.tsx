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
 * The root route's component: what every Authoring page needs, mounted once for as long as the user stays in
 * Authoring. Nothing goes in `App.providers`, which would wrap every app in the site.
 */
const Main = () => {
  const { formatMessage } = useIntl();

  // Registers Authoring's query defaults (one hour `staleTime`, `retry: shouldRetryQuery`) for its key prefix on the
  // shell's query client. This runs during render, so the pages' queries get them on their first render.
  useAuthoringQueryDefaults();

  // Holds back the Studio requests that fail for lack of a Studio session, and signs in again. It only acts on
  // requests to `cmsBaseUrl`, so the other apps sharing the HTTP client are not affected. Installed during render, so
  // the pages' first requests go through it.
  useStudioLoginRedirect();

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
