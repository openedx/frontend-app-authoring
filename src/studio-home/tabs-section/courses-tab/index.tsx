import React, { useEffect } from 'react';
import { FormattedMessage, useIntl } from '@edx/frontend-platform/i18n';
import {
  Icon,
  Row,
  Alert,
  Button,
} from '@openedx/paragon';
import { Error } from '@openedx/paragon/icons';
import { useQueryClient } from '@tanstack/react-query';

import { COURSE_CREATOR_STATES } from '@src/constants';
import { studioHomeQueryKeys, useStudioHomeData } from '@src/studio-home/data/apiHooks';
import CollapsibleStateWithAction from '@src/studio-home/collapsible-state-with-action';
import ProcessingCourses from '@src/studio-home/processing-courses';
import { LoadingSpinner } from '@src/generic/Loading';
import AlertMessage from '@src/generic/alert-message';
import { CourseCardList, CourseListToolbar, useCourseListParams } from '@src/generic/course-list';
import messages from '../messages';
import ContactAdministrator from './contact-administrator';
import './index.scss';
import { CourseImportFilter } from './courses-filters/courses-imported-filter-modal';
import { useCourseImportFilter } from './courses-filters/courses-imported-filter-modal/context';
import { useCourseList } from './CourseListContext';

export interface MigrationStatusProps {
  courseId: string;
}

interface Props {
  showNewCourseContainer?: boolean;
  onClickNewCourse?: () => void;
  /** Show the reruns in progress (or failed) above the list, if there are any. */
  isShowProcessing?: boolean;
  selectedCourseId?: string;
  handleSelect?: (courseId: string) => void;
  cardMigrationStatusWidget?: React.ComponentType<MigrationStatusProps>;
}

/**
 * The paginated, filterable list of courses. Must be inside a `CourseListProvider`.
 */
export const CoursesList: React.FC<Props> = ({
  showNewCourseContainer = false,
  onClickNewCourse = () => {},
  isShowProcessing = false,
  selectedCourseId,
  handleSelect,
  cardMigrationStatusWidget,
}) => {
  const intl = useIntl();
  const { data: studioHomeData } = useStudioHomeData();
  const {
    optimizationEnabled,
    allowCourseReruns,
    rerunCreatorStatus,
    courseCreatorStatus,
  } = studioHomeData || {};
  const {
    data: courseListData,
    isPending,
    isFetching,
    isError,
  } = useCourseList();
  const allCourses = courseListData?.results.courses;
  const inProcessCourseActions = courseListData?.results.inProcessCourseActions || [];
  const { filteredCourses: courses } = useCourseImportFilter() || { filteredCourses: allCourses };
  const {
    params: { currentPage },
    isFiltered,
    updateParams,
    resetParams,
    paramsVersion,
  } = useCourseListParams();
  const queryClient = useQueryClient();

  useEffect(() => {
    // Like the Redux code this replaces, reload the v2 list each time its parameters are set,
    // also to values whose page was shown before. Cached pages stay on screen meanwhile.
    queryClient.invalidateQueries({ queryKey: studioHomeQueryKeys.allCoursesV2() }, { cancelRefetch: false });
  }, [paramsVersion, queryClient]);

  const hasAbilityToCreateCourse = courseCreatorStatus === COURSE_CREATOR_STATES.granted;
  const showRerunLink = Boolean(
    allowCourseReruns
      && rerunCreatorStatus
      && hasAbilityToCreateCourse,
  );
  const isSelectMode = handleSelect !== undefined;
  const showCollapsible = [
    COURSE_CREATOR_STATES.denied,
    COURSE_CREATOR_STATES.pending,
    COURSE_CREATOR_STATES.unrequested,
  ].includes(courseCreatorStatus as any);
  const showProcessingCourses = isShowProcessing
    && !isFiltered
    && !!allowCourseReruns
    && !!rerunCreatorStatus
    && inProcessCourseActions.length > 0;
  const isLoading = isFetching;
  const isNotFilteringCourses = !isFiltered && !isLoading;
  const hasCourses = !!courses && courses.length > 0;
  const MigrationStatusWidget = isSelectMode ? cardMigrationStatusWidget : undefined;
  const cards = (courses ?? []).map(course => ({
    id: course.courseKey,
    displayName: course.displayName,
    org: course.displayOrg || course.org,
    number: course.displayNumber || course.number,
    run: course.run,
    lmsLink: course.lmsLink,
    rerunLink: course.rerunLink,
    url: course.url,
    subtitleBeforeWidget: MigrationStatusWidget ? <MigrationStatusWidget courseId={course.courseKey} /> : null,
  }));

  const handlePageSelected = (page: number) => {
    updateParams({ currentPage: page });
  };

  if (isPending && !isFiltered) {
    return (
      <Row className="m-0 mt-4 justify-content-center">
        <LoadingSpinner />
      </Row>
    );
  }

  return (
    isError && !isFiltered ?
      (
        <AlertMessage
          variant="danger"
          description={
            <Row className="m-0 align-items-center">
              <Icon src={Error} className="text-danger-500 mr-1" />
              <span data-testid="error-failed-message">{intl.formatMessage(messages.courseTabErrorMessage)}</span>
            </Row>
          }
        />
      ) :
      (
        <div className="courses-tab-container">
          {showProcessingCourses && <ProcessingCourses courses={inProcessCourseActions} />}
          <CourseListToolbar
            isLoading={isLoading}
            visibleCount={courses?.length}
            totalCount={courseListData?.count}
            extraFilter={<CourseImportFilter />}
          />
          {hasCourses ?
            (
              <CourseCardList
                courses={cards}
                numPages={courseListData?.numPages}
                currentPage={currentPage}
                onPageChange={handlePageSelected}
                selectedId={isSelectMode ? selectedCourseId : undefined}
                onSelect={handleSelect}
                showRerunLink={showRerunLink}
              />
            ) :
            (!optimizationEnabled && isNotFilteringCourses && (
              <ContactAdministrator
                hasAbilityToCreateCourse={!isSelectMode && hasAbilityToCreateCourse}
                showNewCourseContainer={!isSelectMode && showNewCourseContainer}
                onClickNewCourse={isSelectMode ? () => {} : onClickNewCourse}
              />
            ))}

          {isFiltered && !hasCourses && !isLoading && (
            <Alert className="mt-4">
              <Alert.Heading>
                <FormattedMessage {...messages.coursesTabCourseNotFoundAlertTitle} />
              </Alert.Heading>
              <p data-testid="courses-not-found-alert">
                <FormattedMessage {...messages.coursesTabCourseNotFoundAlertMessage} />
              </p>
              <Button variant="primary" onClick={resetParams}>
                <FormattedMessage {...messages.coursesTabCourseNotFoundAlertCleanFiltersButton} />
              </Button>
            </Alert>
          )}

          {showCollapsible && (
            <CollapsibleStateWithAction
              state={courseCreatorStatus!}
              className="mt-3"
            />
          )}
        </div>
      )
  );
};
