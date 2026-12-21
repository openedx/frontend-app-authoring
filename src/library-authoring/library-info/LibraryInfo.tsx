import { useCallback } from 'react';
import { Button, Hyperlink, Stack } from '@openedx/paragon';
import { FormattedDate, getLinkProps, useIntl } from '@openedx/frontend-base';

import { CONTENT_LIBRARY_PERMISSIONS } from '@src/authz/constants';
import { useUserPermissions } from '@src/authz/data/apiHooks';
import { getAdminConsoleScopeUrl } from '@src/authz/adminConsole';
import messages from './messages';
import LibraryPublishStatus from './LibraryPublishStatus';
import { useLibraryContext } from '../common/context/LibraryContext';
import { SidebarActions, useSidebarContext } from '../common/context/SidebarContext';
import PublicReadToggle from '../components/PublicReadToggle';

const LibraryInfo = () => {
  const intl = useIntl();
  const { libraryId, libraryData, readOnly } = useLibraryContext();
  const { setSidebarAction } = useSidebarContext();
  const { isLoading: isLoadingUserPermissions, data: userPermissions } = useUserPermissions({
    canManageTeam: {
      action: CONTENT_LIBRARY_PERMISSIONS.MANAGE_LIBRARY_TEAM,
      scope: libraryId,
    },
  }, typeof libraryId !== 'undefined');
  // always show link to admin console MFE if it is being used
  const adminConsoleUrl = getAdminConsoleScopeUrl(libraryId);
  const shouldShowAdminConsoleLink = adminConsoleUrl !== null;

  // if the admin console MFE isn't being used, show team modal button for non–read-only users
  const shouldShowTeamModalButton = !shouldShowAdminConsoleLink && !readOnly;

  const openLibraryTeamModal = useCallback(() => {
    setSidebarAction(SidebarActions.ManageTeam);
  }, [setSidebarAction]);

  return (
    <Stack direction="vertical" gap={2.5}>
      <LibraryPublishStatus />
      <Stack gap={3} direction="vertical">
        <span className="font-weight-bold">
          {intl.formatMessage(messages.settingsSectionTitle)}
        </span>
        <PublicReadToggle
          libraryId={libraryId}
          canEditToggle={(!isLoadingUserPermissions && userPermissions?.canManageTeam) || false}
        />
        {adminConsoleUrl && (
          // Styled as an outline button. It is a router link when the Admin Console is an app of this site, so its
          // path gets the router's basename. Otherwise it is a plain anchor.
          <Hyperlink
            {...getLinkProps(adminConsoleUrl)}
            className="my-3 btn btn-outline-primary"
            target="_blank"
          >
            {intl.formatMessage(messages.libraryTeamButtonTitle)}
          </Hyperlink>
        )}
        <span className="font-weight-bold">
          {intl.formatMessage(messages.organizationSectionTitle)}
        </span>
        <span>
          {libraryData?.org}
        </span>
        {shouldShowTeamModalButton && (
          <Button variant="outline-primary" onClick={openLibraryTeamModal}>
            {intl.formatMessage(messages.libraryTeamButtonTitle)}
          </Button>
        )}
      </Stack>
      <Stack gap={3}>
        <span className="font-weight-bold">
          {intl.formatMessage(messages.libraryHistorySectionTitle)}
        </span>
        <Stack gap={1}>
          <span className="small text-gray-500">
            {intl.formatMessage(messages.lastModifiedLabel)}
          </span>
          <span className="small">
            <FormattedDate
              value={libraryData?.updated ?? undefined}
              year="numeric"
              month="long"
              day="2-digit"
            />
          </span>
        </Stack>
        <Stack gap={1}>
          <span className="small text-gray-500">
            {intl.formatMessage(messages.createdLabel)}
          </span>
          <span className="small">
            <FormattedDate
              value={libraryData?.created ?? undefined}
              year="numeric"
              month="long"
              day="2-digit"
            />
          </span>
        </Stack>
      </Stack>
    </Stack>
  );
};

export default LibraryInfo;
