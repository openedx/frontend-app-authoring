import { PageWrap } from '@openedx/frontend-base';
import { Navigate, Outlet, useOutletContext } from 'react-router-dom';

import DiscussionsSettings from '@src/pages-and-resources/discussions';
import type { PagesAndResourcesOutletContext } from '@src/pages-and-resources/PagesAndResources';
import SettingsComponent from '@src/pages-and-resources/SettingsComponent';

/** The panels are for users who may change pages and resources. Others are sent back to the page. */
export const EditablePanels = () => {
  const context = useOutletContext<PagesAndResourcesOutletContext>();
  if (!context.isEditable) {
    return <Navigate to={context.redirectUrl} replace />;
  }
  return <Outlet context={context} />;
};

export const DiscussionsSettingsPanel = () => (
  <PageWrap>
    <DiscussionsSettings />
  </PageWrap>
);

/** A course app's settings, `pages-and-resources/:appId/settings`. */
export const AppSettingsPanel = () => {
  const { redirectUrl } = useOutletContext<PagesAndResourcesOutletContext>();
  return (
    <PageWrap>
      <SettingsComponent url={redirectUrl} />
    </PageWrap>
  );
};
