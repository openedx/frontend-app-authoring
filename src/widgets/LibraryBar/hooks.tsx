import { useIntl } from '@openedx/frontend-base';
import { useLocation } from 'react-router-dom';

import messages from './messages';
import { SidebarActions } from '@src/library-authoring/common/context/SidebarContext';
import { LibQueryParamKeys } from '@src/library-authoring/routes';
import { getAuthoringPath } from '@src/paths';
import { getAdminConsoleScopeUrl } from '@src/authz/adminConsole';

/*
 * These hooks return menu items. An item's `href` is a router path for an Authoring page, or a full URL otherwise. A
 * router path starts at the root path, without the router's basename, so render it as a router link or pass it through
 * `useHref()`.
 */

export const useLibraryToolsMenuItems = (libraryId: string) => {
  const intl = useIntl();

  const items = [
    {
      href: getAuthoringPath(`/library/${libraryId}/backup`),
      title: intl.formatMessage(messages['header.links.exportLibrary']),
    },
    {
      href: getAuthoringPath(`/library/${libraryId}/import`),
      title: intl.formatMessage(messages['header.links.lib.import']),
    },
  ];

  return items;
};

export const useLibrarySettingsMenuItems = (libraryId: string, readOnly: boolean) => {
  const intl = useIntl();
  const location = useLocation();

  /**
   * Where the library's team is managed. If the site has an Admin Console, every user gets its URL, because the Admin
   * Console decides what each user may do there. Otherwise, users who can edit the library get the current page with
   * `?sa=manage-team`, which opens its team modal. Read-only users of a site without an Admin Console get `null`.
   */
  const getTeamAccessUrl = () => {
    const adminConsoleUrl = getAdminConsoleScopeUrl(libraryId);
    if (adminConsoleUrl) {
      return adminConsoleUrl;
    }
    if (readOnly) {
      return null;
    }
    const searchParams = new URLSearchParams(location.search);
    searchParams.set(LibQueryParamKeys.SidebarActions, SidebarActions.ManageTeam);
    return `${location.pathname}?${searchParams.toString()}${location.hash}`;
  };

  const items: { title: string; href: string; }[] = [];

  const teamAccessUrl = getTeamAccessUrl();
  if (teamAccessUrl) {
    items.push({
      title: intl.formatMessage(messages['header.menu.teamAccess']),
      href: teamAccessUrl,
    });
  }

  return items;
};
