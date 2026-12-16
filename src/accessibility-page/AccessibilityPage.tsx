import { useIntl, getExternalLinkUrl, getSiteConfig } from '@openedx/frontend-base';
import { Helmet } from 'react-helmet';
import { Container } from '@openedx/paragon';
// FB-TODO(accessibility-page): Studio header/footer is removed (F7)
import { StudioFooterSlot } from '@edx/frontend-component-footer';

import Header from '../header';
import messages from './messages';
import AccessibilityBody from './AccessibilityBody';
import AccessibilityForm from './AccessibilityForm';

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
      <Header isHiddenMainMenu />
      <Container size="xl" className="px-4">
        <AccessibilityBody
          {...{
            email: ACCESSIBILITY_EMAIL,
            communityAccessibilityLink: getExternalLinkUrl(COMMUNITY_ACCESSIBILITY_LINK),
          }}
        />
        <AccessibilityForm accessibilityEmail={ACCESSIBILITY_EMAIL} />
      </Container>
      <StudioFooterSlot />
    </>
  );
};

export default AccessibilityPage;
