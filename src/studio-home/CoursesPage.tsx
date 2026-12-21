import type { ReactElement } from 'react';
import { Button, MailtoLink } from '@openedx/paragon';
import { Add as AddIcon } from '@openedx/paragon/icons';
import { getSiteConfig, useIntl } from '@openedx/frontend-base';

import CreateNewCourseForm from './create-new-course-form';
import OrganizationSection from './organization-section';
import StudioHomeLayout from './StudioHomeLayout';
import { useStudioHome } from './hooks';
import messages from './messages';
import { CoursesList } from './tabs-section/courses-tab';
import { CourseListProvider } from './tabs-section/courses-tab/CourseListContext';
import tabMessages from './tabs-section/messages';

const CoursesPageContent = () => {
  const intl = useIntl();
  const studioHome = useStudioHome();
  const {
    studioHomeData,
    isShowEmailStaff,
    showNewCourseContainer,
    isShowOrganizationDropdown,
    hasAbilityToCreateNewCourse,
    setShowNewCourseContainer,
  } = studioHome;

  const headerActions: ReactElement[] = [];
  if (isShowEmailStaff) {
    headerActions.push(
      <MailtoLink key="email-staff" to={studioHomeData.studioRequestEmail}>
        {intl.formatMessage(messages.emailStaffBtnText)}
      </MailtoLink>,
    );
  }
  if (hasAbilityToCreateNewCourse) {
    headerActions.push(
      <Button
        key="new-course"
        variant="outline-primary"
        iconBefore={AddIcon}
        size="sm"
        disabled={showNewCourseContainer}
        onClick={() => setShowNewCourseContainer(true)}
      >
        {intl.formatMessage(messages.addNewCourseBtnText)}
      </Button>,
    );
  }

  return (
    <StudioHomeLayout
      title={intl.formatMessage(tabMessages.coursesTabTitle)}
      documentTitle={intl.formatMessage(messages.coursesPageTitle, { siteName: getSiteConfig().siteName })}
      headerActions={headerActions}
      studioHome={studioHome}
    >
      {showNewCourseContainer && <CreateNewCourseForm handleOnClickCancel={() => setShowNewCourseContainer(false)} />}
      {isShowOrganizationDropdown && <OrganizationSection />}
      <CoursesList
        showNewCourseContainer={showNewCourseContainer}
        onClickNewCourse={() => setShowNewCourseContainer(true)}
        isShowProcessing
      />
    </StudioHomeLayout>
  );
};

/** The Courses page (`/home`): the courses the user can author, with the course list parameters kept in its URL. */
const CoursesPage = () => (
  <CourseListProvider paramsInUrl>
    <CoursesPageContent />
  </CourseListProvider>
);

export default CoursesPage;
