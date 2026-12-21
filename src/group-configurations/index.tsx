import { getSiteConfig, useIntl } from '@openedx/frontend-base';
import {
  Container,
  Layout,
  Stack,
  Row,
} from '@openedx/paragon';
import { Helmet } from 'react-helmet';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import { useCourseUserPermissions } from '@src/authz/hooks';
import { getGroupConfigurationsPermissions } from '@src/authz/permissionHelpers';
import { LoadingSpinner } from '@src/generic/Loading';
import PermissionDeniedAlert from '@src/generic/PermissionDeniedAlert';
import SubHeader from '@src/generic/sub-header/SubHeader';
import { SavingErrorAlert } from '@src/generic/saving-error-alert';
import ConnectionErrorAlert from '@src/generic/ConnectionErrorAlert';

import messages from './messages';
import ContentGroupsSection from './content-groups-section';
import ExperimentConfigurationsSection from './experiment-configurations-section';
import TeamGroupsSection from './team-groups-section';
import EnrollmentTrackGroupsSection from './enrollment-track-groups-section';
import GroupConfigurationSidebar from './group-configuration-sidebar';
import { useGroupConfigurations } from './hooks';

const GroupConfigurations = () => {
  const { formatMessage } = useIntl();
  const { courseId, courseDetails } = useCourseAuthoringContext();
  const {
    isLoading,
    anyMutationFailed,
    mutationErrorMessage,
    contentGroupActions,
    experimentConfigurationActions,
    groupConfigurations,
    isLoadingDenied,
  } = useGroupConfigurations();

  const {
    isLoading: isLoadingUserPermissions,
    canViewGroupConfigurations,
    canManageGroupConfigurations,
  } = useCourseUserPermissions(courseId, getGroupConfigurationsPermissions(courseId));

  const {
    shouldShowEnrollmentTrack = false,
    shouldShowExperimentGroups = false,
    experimentGroupConfigurations = [],
    allGroupConfigurations = [],
  } = groupConfigurations ?? {};

  if (!isLoadingUserPermissions && !canViewGroupConfigurations) {
    return (
      <main>
        <PermissionDeniedAlert />
      </main>
    );
  }

  if (isLoadingDenied) {
    return (
      <Container as="main" size="xl" className="course-unit px-4 mt-4">
        <ConnectionErrorAlert />
      </Container>
    );
  }

  if (isLoading) {
    return (
      <main>
        <Row className="m-0 mt-4 justify-content-center">
          <LoadingSpinner />
        </Row>
      </main>
    );
  }

  const enrollmentTrackGroup = shouldShowEnrollmentTrack
    ? allGroupConfigurations.find((group) => group.scheme === 'enrollment_track')
    : null;

  const contentGroup = allGroupConfigurations.find((group) => group.scheme === 'cohort');
  const teamGroups = allGroupConfigurations.filter((group) => group.scheme === 'team');

  return (
    <>
      <Helmet>
        <title>
          {formatMessage(messages.pageTitle, {
            headingTitle: formatMessage(messages.headingTitle),
            courseName: courseDetails?.name ?? '',
            siteName: getSiteConfig().siteName,
          })}
        </title>
      </Helmet>
      <Container as="main" size="xl" className="group-configurations px-4">
        <div className="mt-5" />
        <SubHeader
          title={formatMessage(messages.headingTitle)}
          subtitle={formatMessage(messages.headingSubtitle)}
        />
        <Layout
          lg={[{ span: 9 }, { span: 3 }]}
          md={[{ span: 9 }, { span: 3 }]}
          sm={[{ span: 9 }, { span: 3 }]}
          xs={[{ span: 9 }, { span: 3 }]}
          xl={[{ span: 9 }, { span: 3 }]}
        >
          <Layout.Element>
            <Stack
              gap={3}
              data-testid="group-configurations-main-content-wrapper"
            >
              {!!teamGroups && teamGroups.length > 0 && (
                teamGroups.map((teamGroup) => (
                  <TeamGroupsSection
                    key={teamGroup.id}
                    availableGroup={teamGroup}
                  />
                ))
              )}
              {!!enrollmentTrackGroup && (
                <EnrollmentTrackGroupsSection
                  availableGroup={enrollmentTrackGroup}
                />
              )}
              {!!contentGroup && (
                <ContentGroupsSection
                  availableGroup={contentGroup}
                  contentGroupActions={contentGroupActions}
                  readOnly={!canManageGroupConfigurations}
                />
              )}
              {shouldShowExperimentGroups && (
                <ExperimentConfigurationsSection
                  availableGroups={experimentGroupConfigurations}
                  experimentConfigurationActions={experimentConfigurationActions}
                  readOnly={!canManageGroupConfigurations}
                />
              )}
            </Stack>
          </Layout.Element>
          <Layout.Element>
            <GroupConfigurationSidebar
              courseId={courseId}
              shouldShowExperimentGroups={shouldShowExperimentGroups}
              shouldShowContentGroup={!!contentGroup}
              shouldShowEnrollmentTrackGroup={!!enrollmentTrackGroup}
              readOnly={!canManageGroupConfigurations}
            />
          </Layout.Element>
        </Layout>
      </Container>
      <div className="alert-toast">
        <SavingErrorAlert
          isQueryFailed={anyMutationFailed}
          errorMessage={mutationErrorMessage}
        />
      </div>
    </>
  );
};

export default GroupConfigurations;
