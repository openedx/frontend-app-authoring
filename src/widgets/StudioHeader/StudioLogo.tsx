import { Image } from '@openedx/paragon';
import { getSiteConfig, resolveRouteByRole, useIntl } from '@openedx/frontend-base';
import { Link } from 'react-router-dom';

import { studioHomeRole } from '@src/constants';

import messages from './messages';

/** The shell's own fallback, for a site that sets no `headerLogoImageUrl`. */
const defaultLogoUrl = 'https://edx-cdn.org/v3/default/logo.svg';

/**
 * The site's logo with a "Studio" wordmark beside it, linking to Studio home. It takes the place of the shell's logo on
 * Studio routes.
 *
 * A copy of the shell's `Logo` (frontend-base `shell/Logo.tsx`), which the package does not export yet. It goes once
 * the shell exports its own and that can carry a wordmark.
 */
const StudioLogo = () => {
  const intl = useIntl();
  const { headerLogoImageUrl, siteName } = getSiteConfig();
  const home = resolveRouteByRole(studioHomeRole);

  // The image's alternative text names the link, so the wordmark beside it is not read out again.
  const content = (
    <>
      <Image
        src={headerLogoImageUrl ?? defaultLogoUrl}
        alt={intl.formatMessage(messages.logoAlt, { siteName })}
        style={{ maxHeight: '2rem' }}
      />
      <span className="h4 mb-0 ml-2 text-gray-700" aria-hidden>
        {intl.formatMessage(messages.wordmark)}
      </span>
    </>
  );
  const className = 'd-flex align-items-center flex-shrink-0 text-decoration-none';

  if (!home) {
    return <div className={className}>{content}</div>;
  }
  if (home.isInternal) {
    return <Link to={home.url} className={className}>{content}</Link>;
  }
  return <a href={home.url} className={className}>{content}</a>;
};

export default StudioLogo;
