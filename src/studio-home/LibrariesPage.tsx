import type { ReactElement } from 'react';
import { Button } from '@openedx/paragon';
import { Add as AddIcon } from '@openedx/paragon/icons';
import { FormattedMessage, getSiteConfig, useIntl } from '@openedx/frontend-base';
import { Link, Navigate, useLocation } from 'react-router-dom';

import { getAuthoringPath } from '@src/paths';
import StudioHomeLayout from './StudioHomeLayout';
import { useStudioHome } from './hooks';
import messages from './messages';
import LibrariesV2List from './tabs-section/libraries-v2-tab';
import { WelcomeLibrariesV2Alert } from './tabs-section/libraries-v2-tab/WelcomeLibrariesV2Alert';
import tabMessages from './tabs-section/messages';

/**
 * The Libraries page (`/libraries`): the content libraries the user can author, and the call-out to migrate legacy
 * libraries while some are left.
 *
 * Where Studio has libraries turned off, there is no such page: it sends the user to the Courses page, which is what
 * `/libraries` showed then.
 */
const LibrariesPage = () => {
  const intl = useIntl();
  const { search } = useLocation();
  const studioHome = useStudioHome();
  const {
    isLoadingPage,
    isFailedLoadingPage,
    canCreateNewLibrary,
    librariesV2Enabled,
  } = studioHome;

  if (!isLoadingPage && !isFailedLoadingPage && !librariesV2Enabled) {
    return <Navigate to={{ pathname: getAuthoringPath('/home'), search }} replace />;
  }

  const headerActions: ReactElement[] = [];
  if (canCreateNewLibrary) {
    headerActions.push(
      <Button
        key="new-library"
        as={Link}
        to={getAuthoringPath('/library/create')}
        variant="outline-primary"
        iconBefore={AddIcon}
        size="sm"
      >
        <FormattedMessage {...messages.addNewLibraryBtnText} />
      </Button>,
    );
  }

  return (
    <StudioHomeLayout
      title={intl.formatMessage(tabMessages.librariesTabTitle)}
      documentTitle={intl.formatMessage(messages.librariesPageTitle, { siteName: getSiteConfig().siteName })}
      headerActions={headerActions}
      studioHome={studioHome}
    >
      <WelcomeLibrariesV2Alert />
      <LibrariesV2List />
    </StudioHomeLayout>
  );
};

export default LibrariesPage;
