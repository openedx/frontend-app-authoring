import {
  getSiteConfig,
  Logo,
  resolveRouteByRole,
  useIntl,
} from '@openedx/frontend-base';

import { studioHomeRole } from '@src/constants';

import messages from './messages';

/**
 * The shell's logo with a "Studio" wordmark beside it, linking to Studio home. It replaces the shell's own logo on
 * Studio routes.
 */
const StudioLogo = () => {
  const intl = useIntl();
  const { siteName } = getSiteConfig();

  // The image's alternative text names the link, so the wordmark beside it is not read out again.
  return (
    <Logo
      destinationUrl={resolveRouteByRole(studioHomeRole)?.url}
      alt={intl.formatMessage(messages.logoAlt, { siteName })}
      className="d-flex align-items-center flex-shrink-0 text-decoration-none"
    >
      <span className="h4 mb-0 ml-2 text-gray-700" aria-hidden>
        {intl.formatMessage(messages.wordmark)}
      </span>
    </Logo>
  );
};

export default StudioLogo;
