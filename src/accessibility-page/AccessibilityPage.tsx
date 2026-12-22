import { useIntl, getExternalLinkUrl, getSiteConfig } from '@openedx/frontend-base';
import { Helmet } from 'react-helmet';
import { Container } from '@openedx/paragon';

import messages from './messages';
import AccessibilityBody from './AccessibilityBody';

import { COMMUNITY_ACCESSIBILITY_LINK, ACCESSIBILITY_EMAIL } from './constants';

const AccessibilityPage = () => {
  const intl = useIntl();
  return (
    <>
      <Helmet>
        <title>
          {intl.formatMessage(messages.pageTitle, {
            siteName: getSiteConfig().siteName,
          })}
        </title>
      </Helmet>
      <Container as="main" size="xl" className="px-4">
        <AccessibilityBody
          {...{
            email: ACCESSIBILITY_EMAIL,
            communityAccessibilityLink: getExternalLinkUrl(COMMUNITY_ACCESSIBILITY_LINK),
          }}
        />
      </Container>
    </>
  );
};

export default AccessibilityPage;
