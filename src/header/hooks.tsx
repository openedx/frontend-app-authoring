import { useIntl, getSiteConfig } from '@openedx/frontend-base';
import { Badge } from '@openedx/paragon';
import { getAuthoringPath } from '@src/paths';
import { getPagePath } from '@src/utils';

import { useWaffleFlags } from '@src/data/apiHooks';
import { useStudioHomeData } from '@src/studio-home/data/apiHooks';
import courseOptimizerMessages from '@src/optimizer-page/messages';
import { SidebarActions } from '@src/library-authoring/common/context/SidebarContext';
import { LibQueryParamKeys } from '@src/library-authoring/routes';
import { useCourseUserPermissions } from '@src/authz/hooks';

import * as permissionHelpers from '@src/authz/permissionHelpers';
import { getAdminConsoleScopeUrl, isAdminConsoleEnabled } from '@src/authz/urls';
import { getAuthoringConfig } from '@src/config';
import messages from './messages';

/*
 * These hooks return menu items. An item's `href` is a router path for an Authoring page, or a full URL otherwise. A
 * router path starts at the root path, without the router's basename, so render it as a router link or pass it through
 * `useHref()`.
 */

export const useContentMenuItems = (courseId: string) => {
  const intl = useIntl();
  const waffleFlags = useWaffleFlags(courseId);
  const { data: studioHomeData } = useStudioHomeData();
  const librariesV2Enabled = studioHomeData?.librariesV2Enabled;

  const perms = useCourseUserPermissions(
    courseId,
    {
      ...permissionHelpers.getCourseOutlinePermissions(courseId),
      ...permissionHelpers.getLibraryUpdatesPermissions(courseId),
      ...permissionHelpers.getPagesAndResourcesPermissions(courseId),
      ...permissionHelpers.getCourseUpdatesPermissions(courseId),
      ...permissionHelpers.getFilesPermissions(courseId),
    },
  );

  const items = [
    ...(perms.canViewCourse
      ? [{
        href: getAuthoringPath(`/course/${courseId}`),
        title: intl.formatMessage(messages['header.links.outline']),
      }]
      : []),
    ...(librariesV2Enabled && perms.canViewLibraryUpdates
      ? [{
        href: getAuthoringPath(`/course/${courseId}/libraries`),
        title: intl.formatMessage(messages['header.links.libraries']),
      }]
      : []),
    ...(perms.canViewCourseUpdates ?
      [{
        href: getAuthoringPath(`/course/${courseId}/course_info`),
        title: intl.formatMessage(messages['header.links.updates']),
      }] :
      []),
    ...(perms.canViewPagesAndResources
      ? [{
        href: getPagePath(courseId, 'true', 'tabs'),
        title: intl.formatMessage(messages['header.links.pages']),
      }]
      : []),
    ...(perms.canViewFiles
      ? [{
        href: getAuthoringPath(`/course/${courseId}/assets`),
        title: intl.formatMessage(messages['header.links.filesAndUploads']),
      }] :
      []),
  ];

  if (
    getAuthoringConfig().ENABLE_VIDEO_UPLOAD_PAGE_LINK_IN_CONTENT_DROPDOWN ||
    waffleFlags.useNewVideoUploadsPage
  ) {
    items.push({
      href: getAuthoringPath(`/course/${courseId}/videos`),
      title: intl.formatMessage(messages['header.links.videoUploads']),
    });
  }

  return items;
};

export const useSettingMenuItems = (courseId: string) => {
  const intl = useIntl();
  const { data: studioHomeData } = useStudioHomeData();
  const legacyCanAccessAdvancedSettings = studioHomeData?.canAccessAdvancedSettings;

  /*
    AuthZ for Course Authoring
    If authz.enable_course_authoring flag is enabled, validate permissions using AuthZ API.
    Otherwise, fallback to existing logic.
  */
  const perms = useCourseUserPermissions(courseId, {
    ...permissionHelpers.getAdvancedSettingsPermissions(courseId),
    ...permissionHelpers.getGradingPermissions(courseId),
    ...permissionHelpers.getScheduleAndDetailsPermissions(courseId),
    ...permissionHelpers.getCourseTeamPermissions(courseId),
    ...permissionHelpers.getGroupConfigurationsPermissions(courseId),
    ...permissionHelpers.getCertificatesPermissions(courseId),
  });

  // While permissions (or the authz waffle flag) are loading, don't fall back to the
  // legacy value: it would briefly show the link (and the Settings dropdown) to users
  // that authz then denies.
  const canAccessAdvancedSettings = perms.isAuthzEnabled
    ? perms.canViewAdvancedSettings
    : !perms.isLoading && legacyCanAccessAdvancedSettings;

  // With authz on, the team is managed in the Admin Console if the site has one. Otherwise, in Studio's team page.
  const adminConsoleUrl = perms.isAuthzEnabled ? getAdminConsoleScopeUrl(courseId) : null;

  const items = [
    ...(perms.canViewScheduleAndDetails
      ? [{
        href: getAuthoringPath(`/course/${courseId}/settings/details`),
        title: intl.formatMessage(messages['header.links.scheduleAndDetails']),
      }]
      : []),
    ...(perms.canViewGradingSettings
      ? [{
        href: getAuthoringPath(`/course/${courseId}/settings/grading`),
        title: intl.formatMessage(messages['header.links.grading']),
      }]
      : []),
    ...(perms.canViewCourseTeam
      ? [
        adminConsoleUrl
          ? {
            href: adminConsoleUrl,
            title: intl.formatMessage(messages['header.links.roles.permissions']),
            target: '_blank',
          }
          : {
            href: getAuthoringPath(`/course/${courseId}/course_team`),
            title: intl.formatMessage(messages['header.links.courseTeam']),
          },
      ]
      : []),
    ...(perms.canViewGroupConfigurations
      ? [{
        href: getAuthoringPath(`/course/${courseId}/group_configurations`),
        title: intl.formatMessage(messages['header.links.groupConfigurations']),
      }]
      : []),
    ...(canAccessAdvancedSettings
      ? [{
        href: getAuthoringPath(`/course/${courseId}/settings/advanced`),
        title: intl.formatMessage(messages['header.links.advancedSettings']),
      }] :
      []),
  ];
  if (getAuthoringConfig().ENABLE_CERTIFICATE_PAGE && perms.canViewCertificates) {
    items.push({
      href: getAuthoringPath(`/course/${courseId}/certificates`),
      title: intl.formatMessage(messages['header.links.certificates']),
    });
  }
  return items;
};

export const useToolsMenuItems = (courseId: string) => {
  const intl = useIntl();
  const studioBaseUrl = getSiteConfig().cmsBaseUrl;

  const perms = useCourseUserPermissions(courseId, {
    ...permissionHelpers.getCourseOutlinePermissions(courseId),
    ...permissionHelpers.getChecklistsPermissions(courseId),
    ...permissionHelpers.getImportExportPermissions(courseId),
  });

  const items = [
    ...(perms.canImportCourse
      ? [{
        href: getAuthoringPath(`/course/${courseId}/import`),
        title: intl.formatMessage(messages['header.links.import']),
      }]
      : []),
    ...(perms.canExportCourse
      ? [{
        href: getAuthoringPath(`/course/${courseId}/export`),
        title: intl.formatMessage(messages['header.links.exportCourse']),
      }]
      : []),
    ...(getAuthoringConfig().ENABLE_TAGGING_TAXONOMY_PAGES && perms.canExportTags
      ? [{
        href: `${studioBaseUrl}/course/${courseId}#export-tags`,
        title: intl.formatMessage(messages['header.links.exportTags']),
      }] :
      []),
    ...(perms.canViewChecklists
      ? [{
        href: getAuthoringPath(`/course/${courseId}/checklists`),
        title: intl.formatMessage(messages['header.links.checklists']),
      }]
      : []),
    ...(perms.canEditCourseContent ?
      [{
        href: getAuthoringPath(`/course/${courseId}/optimizer`),
        title: (
          <>
            {intl.formatMessage(messages['header.links.optimizer'])}
            <Badge variant="primary" className="ml-2">{intl.formatMessage(courseOptimizerMessages.new)}</Badge>
          </>
        ),
      }] :
      []),
  ];

  return items;
};

export const useLibraryToolsMenuItems = (itemId: string) => {
  const intl = useIntl();

  const items = [
    {
      href: getAuthoringPath(`/library/${itemId}/backup`),
      title: intl.formatMessage(messages['header.links.exportLibrary']),
    },
    {
      href: getAuthoringPath(`/library/${itemId}/import`),
      title: intl.formatMessage(messages['header.links.lib.import']),
    },
  ];

  return items;
};

export const useLibrarySettingsMenuItems = (itemId: string, readOnly: boolean) => {
  const intl = useIntl();

  const openTeamAccessModalUrl = () => {
    // always show link to admin console MFE if it is being used
    const shouldShowAdminConsoleLink = isAdminConsoleEnabled();

    // if the admin console MFE isn't being used, show team modal button for non–read-only users
    const shouldShowTeamModalButton = !shouldShowAdminConsoleLink && !readOnly;
    if (shouldShowTeamModalButton) {
      if (!window.location.href) {
        return null;
      }
      const url = new URL(window.location.href);
      // Set ?sa=manage-team in url which in turn opens team access modal
      url.searchParams.set(LibQueryParamKeys.SidebarActions, SidebarActions.ManageTeam);
      return url.toString();
    }
    if (shouldShowAdminConsoleLink) {
      return getAdminConsoleScopeUrl(itemId);
    }
    return null;
  };

  const items: { title: string; href: string; }[] = [];

  const teamAccessUrl = openTeamAccessModalUrl();
  if (teamAccessUrl) {
    items.push({
      title: intl.formatMessage(messages['header.menu.teamAccess']),
      href: teamAccessUrl,
    });
  }

  return items;
};
