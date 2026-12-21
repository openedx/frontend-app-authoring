import { Helmet } from 'react-helmet';
import { getSiteConfig, useIntl } from '@openedx/frontend-base';

import ContentTagsDrawer from '@src/content-tags-drawer/ContentTagsDrawer';
import messages from '@src/content-tags-drawer/messages';

/**
 * `tagging/components/widget/:contentId`: the tags drawer, as a page legacy Studio shows in an iframe. The page sets the
 * document title and renders the page's one `main`. The drawer sets neither, because the outline, the unit page and
 * the library sidebars render it inside their own pages.
 */
export const ContentTagsDrawerPage = () => {
  const intl = useIntl();
  return (
    <main>
      <Helmet>
        <title>{intl.formatMessage(messages.pageTitle, { siteName: getSiteConfig().siteName })}</title>
      </Helmet>
      <ContentTagsDrawer />
    </main>
  );
};
