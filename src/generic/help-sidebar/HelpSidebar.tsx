import { type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import classNames from 'classnames';
import { useIntl } from '@openedx/frontend-base';

import { useCourseUserPermissions } from '@src/authz/hooks';
import * as permissionHelpers from '@src/authz/permissionHelpers';
import { getAdminConsoleScopeUrl } from '@src/authz/adminConsole';
import { otherLinkURLParams } from './constants';
import messages from './messages';
import HelpSidebarLink from './HelpSidebarLink';

interface HelpSidebarProps {
  courseId: string;
  showOtherSettings?: boolean;
  proctoredExamSettingsUrl?: string;
  children: ReactNode;
  className?: string;
}

const HelpSidebar = ({
  courseId,
  showOtherSettings = false,
  proctoredExamSettingsUrl = '',
  children,
  className,
}: HelpSidebarProps) => {
  const intl = useIntl();
  const { pathname } = useLocation();
  const {
    grading,
    courseTeam,
    advancedSettings,
    scheduleAndDetails,
    groupConfigurations,
  } = otherLinkURLParams;
  const showOtherLink = (params) => !pathname.includes(params);

  /*
    AuthZ for Course Authoring
    If authz.enable_course_authoring flag is enabled, validate permissions using AuthZ API.
  */
  const perms = useCourseUserPermissions(courseId, {
    ...permissionHelpers.getScheduleAndDetailsPermissions(courseId),
    ...permissionHelpers.getGradingPermissions(courseId),
    ...permissionHelpers.getCourseTeamPermissions(courseId),
    ...permissionHelpers.getGroupConfigurationsPermissions(courseId),
    ...permissionHelpers.getAdvancedSettingsPermissions(courseId),
    ...permissionHelpers.getPagesAndResourcesPermissions(courseId),
  });
  // With authz on, the team is managed in the Admin Console if the site has one. Otherwise, in Studio's team page.
  const adminConsoleUrl = perms.isAuthzEnabled ? getAdminConsoleScopeUrl(courseId) : null;

  return (
    <aside className={classNames('help-sidebar', className)}>
      <div className="help-sidebar-about">{children}</div>
      {showOtherSettings && (
        <>
          <hr />
          <div className="help-sidebar-other">
            <h4 className="help-sidebar-other-title">
              {intl.formatMessage(messages.sidebarTitleOther)}
            </h4>
            <nav
              className="help-sidebar-other-links"
              aria-label={intl.formatMessage(messages.sidebarTitleOther)}
            >
              <ul className="p-0 mb-0">
                {showOtherLink(scheduleAndDetails) && perms.canViewScheduleAndDetails && (
                  <HelpSidebarLink
                    pathToPage={`/course/${courseId}/${scheduleAndDetails}`}
                    title={intl.formatMessage(
                      messages.sidebarLinkToScheduleAndDetails,
                    )}
                    isNewPage
                  />
                )}
                {showOtherLink(grading) && perms.canViewGradingSettings && (
                  <HelpSidebarLink
                    pathToPage={`/course/${courseId}/${grading}`}
                    title={intl.formatMessage(messages.sidebarLinkToGrading)}
                    isNewPage
                  />
                )}
                {showOtherLink(courseTeam) && perms.canViewCourseTeam && (
                  /*
                    canViewCourseTeam is true both with the AuthZ permission and with the flag off (permissions
                    fall back to true), so isAuthzEnabled picks the destination: Admin Console or legacy Course Team.
                  */
                  adminConsoleUrl ?
                    (
                      // Not a `HelpSidebarLink`, which only takes paths under Authoring's root. The Admin Console's
                      // URL is a path elsewhere in the site when it is one of the site's apps, or a full URL otherwise.
                      <li className="sidebar-link">
                        <Link to={adminConsoleUrl}>
                          {intl.formatMessage(messages.sidebarLinkToRolesAndPermissions)}
                        </Link>
                      </li>
                    ) :
                    (
                      <HelpSidebarLink
                        pathToPage={`/course/${courseId}/${courseTeam}`}
                        title={intl.formatMessage(messages.sidebarLinkToCourseTeam)}
                        isNewPage
                      />
                    )
                )}
                {showOtherLink(groupConfigurations) && perms.canViewGroupConfigurations && (
                  <HelpSidebarLink
                    pathToPage={`/course/${courseId}/${groupConfigurations}`}
                    title={intl.formatMessage(
                      messages.sidebarLinkToGroupConfigurations,
                    )}
                    isNewPage
                  />
                )}
                {showOtherLink(advancedSettings) && perms.canViewAdvancedSettings && (
                  <HelpSidebarLink
                    pathToPage={`/course/${courseId}/${advancedSettings}`}
                    title={intl.formatMessage(messages.sidebarLinkToAdvancedSettings)}
                    isNewPage
                  />
                )}
                {proctoredExamSettingsUrl && perms.canManagePagesAndResources && (
                  <HelpSidebarLink
                    pathToPage={proctoredExamSettingsUrl}
                    title={intl.formatMessage(
                      messages.sidebarLinkToProctoredExamSettings,
                    )}
                  />
                )}
              </ul>
            </nav>
          </div>
        </>
      )}
    </aside>
  );
};

export default HelpSidebar;
