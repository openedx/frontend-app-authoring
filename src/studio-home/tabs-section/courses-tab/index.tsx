import React, { useState } from 'react';
import { FormattedMessage, useIntl } from '@edx/frontend-platform/i18n';
import {
  Icon,
  Row,
  Pagination,
  Alert,
  Button,
  Form,
} from '@openedx/paragon';
import { Error } from '@openedx/paragon/icons';

import { COURSE_CREATOR_STATES } from '@src/constants';
import { type Course } from '@src/studio-home/data/api';
import { useStudioHomeData } from '@src/studio-home/data/apiHooks';
import { CardItem } from '@src/studio-home/card-item';
import CollapsibleStateWithAction from '@src/studio-home/collapsible-state-with-action';
import ProcessingCourses from '@src/studio-home/processing-courses';
import { LoadingSpinner } from '@src/generic/Loading';
import AlertMessage from '@src/generic/alert-message';
import messages from '../messages';
import CoursesFilters from './courses-filters';
import ContactAdministrator from './contact-administrator';
import './index.scss';
import { useCourseImportFilter } from './courses-filters/courses-imported-filter-modal/context';
import { useCourseList, useCourseListParams } from './CourseListContext';

export interface MigrationStatusProps {
  courseId: string;
}

interface CardListProps {
  courses?: Course[];
  numPages?: number;
  currentPage: number;
  handlePageSelected: (page: any) => void;
  handleCleanFilters: () => void;
  onClickCard?: (courseId: string) => void;
  isLoading: boolean;
  isFiltered: boolean;
  hasAbilityToCreateCourse?: boolean;
  showNewCourseContainer?: boolean;
  onClickNewCourse?: () => void;
  inSelectMode?: boolean;
  selectedCourseId?: string;
  migrationStatusWidget?: React.ComponentType<MigrationStatusProps>;
}

const CardList = ({
  courses,
  numPages = 0,
  currentPage,
  handlePageSelected,
  handleCleanFilters,
  onClickCard,
  isLoading,
  isFiltered,
  hasAbilityToCreateCourse = false,
  showNewCourseContainer = false,
  onClickNewCourse = () => {},
  inSelectMode = false,
  selectedCourseId,
  migrationStatusWidget,
}: CardListProps) => {
  const { data: studioHomeData } = useStudioHomeData();
  const optimizationEnabled = studioHomeData?.optimizationEnabled;

  const isNotFilteringCourses = !isFiltered && !isLoading;
  const hasCourses = !!courses && courses.length > 0;
  const MigrationStatusWidget = migrationStatusWidget;

  return (
    <>
      {hasCourses ?
        (
          <>
            {courses.map(
              ({
                courseKey,
                displayName,
                lmsLink,
                org,
                displayOrg,
                rerunLink,
                number,
                displayNumber,
                run,
                url,
              }) => (
                <CardItem
                  key={courseKey}
                  courseKey={courseKey}
                  onClick={() => onClickCard?.(courseKey)}
                  itemId={courseKey}
                  displayName={displayName}
                  lmsLink={lmsLink}
                  rerunLink={rerunLink}
                  org={displayOrg || org}
                  number={displayNumber || number}
                  run={run}
                  url={url}
                  selectMode={inSelectMode ? 'single' : undefined}
                  selectPosition={inSelectMode ? 'card' : undefined}
                  isSelected={inSelectMode && selectedCourseId === courseKey}
                  subtitleBeforeWidget={MigrationStatusWidget && <MigrationStatusWidget courseId={courseKey} />}
                />
              ),
            )}

            {numPages > 1 && (
              <Pagination
                className="d-flex justify-content-center w-100"
                paginationLabel="pagination navigation"
                pageCount={numPages}
                currentPage={currentPage}
                onPageSelect={handlePageSelected}
              />
            )}
          </>
        ) :
        (!optimizationEnabled && isNotFilteringCourses && (
          <ContactAdministrator
            hasAbilityToCreateCourse={hasAbilityToCreateCourse}
            showNewCourseContainer={showNewCourseContainer}
            onClickNewCourse={onClickNewCourse}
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
          <Button variant="primary" onClick={handleCleanFilters}>
            <FormattedMessage {...messages.coursesTabCourseNotFoundAlertCleanFiltersButton} />
          </Button>
        </Alert>
      )}
    </>
  );
};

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
  const { params, updateParams, resetParams } = useCourseListParams();
  const { currentPage, isFiltered } = params;
  // Counts the times the filters were cleared. The filter controls keep what was typed and picked
  // in their own state, so clearing creates them anew.
  const [clearCount, setClearCount] = useState(0);
  const hasAbilityToCreateCourse = courseCreatorStatus === COURSE_CREATOR_STATES.granted;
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
  const inSelectMode = handleSelect !== undefined;

  const handlePageSelected = (page: number) => {
    updateParams({ currentPage: page, isFiltered: true });
  };

  const handleCleanFilters = () => {
    resetParams();
    setClearCount((count) => count + 1);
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
          <div className="d-flex flex-row align-items-center justify-content-between my-4">
            <CoursesFilters key={clearCount} isLoading={isLoading} />
            <p data-testid="pagination-info" className="my-0">
              {intl.formatMessage(messages.coursesPaginationInfo, {
                length: courses?.length,
                total: courseListData?.count,
              })}
            </p>
          </div>
          {inSelectMode ?
            (
              <Form.RadioSet
                name="select-courses"
                value={selectedCourseId}
                onChange={(e) => handleSelect(e.target.value)}
              >
                <CardList
                  courses={courses}
                  numPages={courseListData?.numPages}
                  currentPage={currentPage}
                  onClickCard={handleSelect}
                  handlePageSelected={handlePageSelected}
                  handleCleanFilters={handleCleanFilters}
                  isLoading={isLoading}
                  isFiltered={isFiltered || false}
                  inSelectMode
                  selectedCourseId={selectedCourseId}
                  migrationStatusWidget={cardMigrationStatusWidget}
                />
              </Form.RadioSet>
            ) :
            (
              <CardList
                courses={courses}
                numPages={courseListData?.numPages}
                currentPage={currentPage}
                handlePageSelected={handlePageSelected}
                handleCleanFilters={handleCleanFilters}
                isLoading={isLoading}
                isFiltered={isFiltered || false}
                hasAbilityToCreateCourse={hasAbilityToCreateCourse}
                showNewCourseContainer={showNewCourseContainer}
                onClickNewCourse={onClickNewCourse}
              />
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
