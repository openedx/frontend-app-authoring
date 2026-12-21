import { useIntl } from '@openedx/frontend-base';
import {
  Tab,
  Tabs,
  useToggle,
} from '@openedx/paragon';
import { SchoolOutline, Tag } from '@openedx/paragon/icons';
import { Link } from 'react-router-dom';

import { useCourseUserPermissions } from '@src/authz/hooks';
import {
  getAdvancedSettingsPermissions,
  getCourseTeamPermissions,
  getGradingPermissions,
  getGroupConfigurationsPermissions,
  getPagesAndResourcesPermissions,
  getScheduleAndDetailsPermissions,
  getTagsPermissions,
} from '@src/authz/permissionHelpers';
import { getAdminConsoleScopeUrl } from '@src/authz/adminConsole';
import { ContentTagsDrawerSheet, ContentTagsSnippet } from '@src/content-tags-drawer';
import { useCourseSettings } from '@src/data/apiHooks';
import { ComponentCountSnippet } from '@src/generic/block-type-utils';
import { HelpSidebarLink, otherLinkURLParams } from '@src/generic/help-sidebar';
import { SidebarContent, SidebarSection, SidebarTitle } from '@src/generic/sidebar';
import { useGetBlockTypes } from '@src/search-manager';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';

import { useCourseDetails } from '@src/course-outline/data/apiHooks';
import messages from '../messages';
import { useOutlineSidebarContext } from '@src/course-outline/outline-sidebar/OutlineSidebarContext';
import { useEffect } from 'react';

const DetailsTab = () => {
  const intl = useIntl();

  const { courseId } = useCourseAuthoringContext();
  const { data: componentData } = useGetBlockTypes(
    [`context_key = "${courseId}"`],
    'course',
  );
  const [isManageTagsDrawerOpen, openManageTagsDrawer, closeManageTagsDrawer] = useToggle(false);
  const { canManageTags } = useCourseUserPermissions(courseId, getTagsPermissions(courseId));

  return (
    <>
      <SidebarContent>
        <SidebarSection
          title={intl.formatMessage(messages.sidebarSectionSummary)}
          icon={SchoolOutline}
        >
          {componentData && <ComponentCountSnippet componentData={componentData} />}
        </SidebarSection>
        <SidebarSection
          title={intl.formatMessage(messages.sidebarSectionTaxonomy)}
          icon={Tag}
          actions={canManageTags ?
            [
              {
                label: intl.formatMessage(messages.sidebarSectionTaxonomyManageTags),
                onClick: openManageTagsDrawer,
              },
            ] :
            undefined}
        >
          <ContentTagsSnippet contentId={courseId} />
        </SidebarSection>
      </SidebarContent>
      <ContentTagsDrawerSheet
        id={courseId}
        onClose={closeManageTagsDrawer}
        showSheet={isManageTagsDrawerOpen}
      />
    </>
  );
};

const SettingsTab = () => {
  const intl = useIntl();
  const { courseId } = useCourseAuthoringContext();
  const { data: courseSettingsData } = useCourseSettings(courseId);

  const {
    grading,
    courseTeam,
    advancedSettings,
    scheduleAndDetails,
    groupConfigurations,
  } = otherLinkURLParams;
  const proctoredExamSettingsUrl = courseSettingsData?.mfeProctoredExamSettingsUrl;

  /*
    AuthZ for Course Authoring
    If authz.enable_course_authoring flag is enabled, validate permissions using AuthZ API.
  */
  const perms = useCourseUserPermissions(courseId, {
    ...getScheduleAndDetailsPermissions(courseId),
    ...getGradingPermissions(courseId),
    ...getCourseTeamPermissions(courseId),
    ...getGroupConfigurationsPermissions(courseId),
    ...getAdvancedSettingsPermissions(courseId),
    ...getPagesAndResourcesPermissions(courseId),
  });
  // With authz on, the team is managed in the Admin Console if the site has one. Otherwise, in Studio's team page.
  const adminConsoleUrl = perms.isAuthzEnabled ? getAdminConsoleScopeUrl(courseId) : null;

  return (
    <SidebarSection
      title={intl.formatMessage(messages.settingsTabText)}
    >
      {perms.canViewScheduleAndDetails && (
        <HelpSidebarLink
          as="span"
          pathToPage={`/course/${courseId}/${scheduleAndDetails}`}
          title={intl.formatMessage(
            messages.sidebarLinkToScheduleAndDetails,
          )}
          isNewPage
        />
      )}
      {perms.canViewGradingSettings && (
        <HelpSidebarLink
          as="span"
          pathToPage={`/course/${courseId}/${grading}`}
          title={intl.formatMessage(messages.sidebarLinkToGrading)}
          isNewPage
        />
      )}
      {perms.canViewCourseTeam && (
        /*
          canViewCourseTeam is true both with the AuthZ permission and with the flag off (permissions
          fall back to true), so isAuthzEnabled picks the destination: Admin Console or legacy Course Team.
        */
        adminConsoleUrl ?
          (
            // Not a `HelpSidebarLink`, which only takes paths under Authoring's root. The Admin Console's URL is a
            // path elsewhere in the site when it is one of the site's apps, or a full URL otherwise.
            <span className="sidebar-link">
              <Link to={adminConsoleUrl}>
                {intl.formatMessage(messages.sidebarLinkToRolesAndPermissions)}
              </Link>
            </span>
          ) :
          (
            <HelpSidebarLink
              as="span"
              pathToPage={`/course/${courseId}/${courseTeam}`}
              title={intl.formatMessage(messages.sidebarLinkToCourseTeam)}
              isNewPage
            />
          )
      )}
      {perms.canViewGroupConfigurations && (
        <HelpSidebarLink
          as="span"
          pathToPage={`/course/${courseId}/${groupConfigurations}`}
          title={intl.formatMessage(messages.sidebarLinkToGroupConfigurations)}
          isNewPage
        />
      )}
      {perms.canViewAdvancedSettings && (
        <HelpSidebarLink
          as="span"
          pathToPage={`/course/${courseId}/${advancedSettings}`}
          title={intl.formatMessage(messages.sidebarLinkToAdvancedSettings)}
          isNewPage
        />
      )}
      {proctoredExamSettingsUrl && perms.canManagePagesAndResources && (
        <HelpSidebarLink
          as="span"
          pathToPage={proctoredExamSettingsUrl}
          title={intl.formatMessage(
            messages.sidebarLinkToProctoredExamSettings,
          )}
          isNewPage
        />
      )}
    </SidebarSection>
  );
};

export const CourseInfoSidebar = () => {
  const intl = useIntl();
  const { courseId } = useCourseAuthoringContext();
  const { data: courseDetails } = useCourseDetails(courseId);
  const { currentTabKey, setCurrentTabKey } = useOutlineSidebarContext();

  useEffect(() => {
    if (!currentTabKey) {
      // Set default Tab key
      setCurrentTabKey('info');
    }
  }, [currentTabKey, setCurrentTabKey]);

  return (
    <>
      <SidebarTitle
        title={courseDetails?.title || ''}
        icon={SchoolOutline}
      />
      <Tabs
        variant="tabs"
        className="my-2 mx-n3.5"
        id="course-info-tabs"
        mountOnEnter
        activeKey={currentTabKey}
        onSelect={setCurrentTabKey}
      >
        <Tab eventKey="info" title={intl.formatMessage(messages.infoTabText)}>
          <DetailsTab />
        </Tab>
        <Tab eventKey="settings" title={intl.formatMessage(messages.settingsTabText)}>
          <SettingsTab />
        </Tab>
      </Tabs>
    </>
  );
};
