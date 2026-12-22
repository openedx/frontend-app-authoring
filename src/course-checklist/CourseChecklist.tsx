import { useIntl, getSiteConfig } from '@openedx/frontend-base';
import { Helmet } from 'react-helmet';
import { Container, Stack } from '@openedx/paragon';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import { useCourseUserPermissions } from '@src/authz/hooks';
import { getChecklistsPermissions } from '@src/authz/permissionHelpers';
import SubHeader from '@src/generic/sub-header/SubHeader';

import messages from './messages';
import AriaLiveRegion from './AriaLiveRegion';
import ChecklistSection from './ChecklistSection';
import ConnectionErrorAlert from '@src/generic/ConnectionErrorAlert';
import Loading from '@src/generic/Loading';
import PermissionDeniedAlert from '@src/generic/PermissionDeniedAlert';
import { getAuthoringConfig } from '@src/config';
import { useCourseBestPractices, useCourseLaunch } from './data/apiHooks';

const CourseChecklist = () => {
  const intl = useIntl();
  const { courseId, courseDetails } = useCourseAuthoringContext();
  const enableQuality = getAuthoringConfig().ENABLE_CHECKLIST_QUALITY;

  const {
    data: bestPracticeData,
    isPending: isPendingBestPacticeData,
  } = useCourseBestPractices({ courseId });

  const {
    data: launchData,
    isPending: isPendingLaunchData,
    failureReason: launchError,
  } = useCourseLaunch({ courseId });

  const isLoadingDenied = launchError?.response?.status === 403;

  const {
    isLoading: isLoadingUserPermissions,
    canViewChecklists,
  } = useCourseUserPermissions(courseId, getChecklistsPermissions(courseId));

  // The page has one `<main>` in every state.
  if (isLoadingUserPermissions) {
    return (
      <main>
        <Loading />
      </main>
    );
  }

  if (!canViewChecklists) {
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

  return (
    <>
      <Helmet>
        <title>
          {intl.formatMessage(messages.pageTitle, {
            headingTitle: intl.formatMessage(messages.headingTitle),
            courseName: courseDetails?.name ?? '',
            siteName: getSiteConfig().siteName,
          })}
        </title>
      </Helmet>
      <Container as="main" size="xl" className="p-4 pt-4.5">
        <SubHeader
          title={intl.formatMessage(messages.headingTitle)}
          subtitle={intl.formatMessage(messages.headingSubtitle)}
        />
        <AriaLiveRegion
          {...{
            isCourseLaunchChecklistLoading: isPendingLaunchData,
            isCourseBestPracticeChecklistLoading: isPendingBestPacticeData,
            enableQuality,
          }}
        />
        <Stack gap={4}>
          <ChecklistSection
            courseId={courseId}
            dataHeading={intl.formatMessage(messages.launchChecklistLabel)}
            data={launchData}
            idPrefix="launchChecklist"
            isLoading={isPendingLaunchData}
          />
          {enableQuality && (
            <ChecklistSection
              courseId={courseId}
              dataHeading={intl.formatMessage(messages.bestPracticesChecklistLabel)}
              data={bestPracticeData}
              idPrefix="bestPracticesChecklist"
              isLoading={isPendingBestPacticeData}
            />
          )}
        </Stack>
      </Container>
    </>
  );
};

export default CourseChecklist;
