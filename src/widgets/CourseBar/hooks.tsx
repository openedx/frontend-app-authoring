import { useIntl } from '@openedx/frontend-base';
import { Badge } from '@openedx/paragon';
import { getAuthoringPath } from '@src/paths';
import { getPagePath } from '@src/utils';

import { useWaffleFlags } from '@src/data/apiHooks';
import { useStudioHomeData } from '@src/studio-home/data/apiHooks';
import { useCourseUserPermissions } from '@src/authz/hooks';

import {
  getAdvancedSettingsPermissions,
  getCertificatesPermissions,
  getChecklistsPermissions,
  getCourseOutlinePermissions,
  getCourseTeamPermissions,
  getCourseUpdatesPermissions,
  getFilesPermissions,
  getGradingPermissions,
  getGroupConfigurationsPermissions,
  getImportExportPermissions,
  getLibraryUpdatesPermissions,
  getPagesAndResourcesPermissions,
  getScheduleAndDetailsPermissions,
} from '@src/authz/permissionHelpers';
import { getAdminConsoleScopeUrl } from '@src/authz/adminConsole';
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
      ...getCourseOutlinePermissions(courseId),
      ...getLibraryUpdatesPermissions(courseId),
      ...getPagesAndResourcesPermissions(courseId),
      ...getCourseUpdatesPermissions(courseId),
      ...getFilesPermissions(courseId),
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
    ...getAdvancedSettingsPermissions(courseId),
    ...getGradingPermissions(courseId),
    ...getScheduleAndDetailsPermissions(courseId),
    ...getCourseTeamPermissions(courseId),
    ...getGroupConfigurationsPermissions(courseId),
    ...getCertificatesPermissions(courseId),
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

  const perms = useCourseUserPermissions(courseId, {
    ...getCourseOutlinePermissions(courseId),
    ...getChecklistsPermissions(courseId),
    ...getImportExportPermissions(courseId),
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
        // The outline exports the tags when its URL has this hash, even if the outline is already showing.
        href: getAuthoringPath(`/course/${courseId}#export-tags`),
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
            <Badge variant="primary" className="ml-2">
              {intl.formatMessage(messages['header.links.optimizer.new'])}
            </Badge>
          </>
        ),
      }] :
      []),
  ];

  return items;
};
