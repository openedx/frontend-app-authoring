import { useIntl } from '@openedx/frontend-base';
import { useLocation } from 'react-router-dom';

import messages from './messages';
import { SidebarActions } from '@src/library-authoring/common/context/SidebarContext';
import { LibQueryParamKeys } from '@src/library-authoring/routes';
import { getAuthoringPath } from '@src/paths';
import { getAdminConsoleScopeUrl } from '@src/authz/adminConsole';

/*
 * An item's `href` is a router path when it is an Authoring page (under the root path, without the router's basename:
 * render it as a router link, or pass it through `useHref()`), and a full URL otherwise.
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
   * Where the library's team is managed: the Admin Console when the site has one, for every user, since it decides
   * what each may do there. Otherwise the team modal of the page the user is on, which `?sa=manage-team` opens, for
   * users who can edit the library. `null` for a read-only user of a site without an Admin Console.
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
