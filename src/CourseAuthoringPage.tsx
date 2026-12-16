import React from 'react';

import {
  useLocation,
} from 'react-router-dom';
// FB-TODO(src): Studio header/footer is removed (F7)
import { StudioFooterSlot } from '@edx/frontend-component-footer';
import Header from './header';
import NotFoundAlert from './generic/NotFoundAlert';
import { useStudioHomeData } from './studio-home/data/apiHooks';
import { RequestStatus } from './data/constants';
import Loading from './generic/Loading';
import { useCourseAuthoringContext } from './CourseAuthoringContext';

interface Props {
  children?: React.ReactNode;
}

const CourseAuthoringPage = ({ children }: Props) => {
  // Load the Studio Home data (the header menus and the outline read some of its
  // flags) while the course details load. It is loaded again every time a course
  // is opened, so that those flags are current, and a failed load is tried again.
  // The other readers share this query, so they don't cause more requests.
  useStudioHomeData({ reloadOnMount: true });

  const { courseId, courseDetails, courseDetailStatus } = useCourseAuthoringContext();
  const courseNumber = courseDetails?.number;
  const courseOrg = courseDetails?.org;
  const courseTitle = courseDetails?.name;
  const inProgress = courseDetailStatus === RequestStatus.IN_PROGRESS || courseDetailStatus === RequestStatus.PENDING;
  const { pathname } = useLocation();
  const isEditor = pathname.includes('/editor');

  if (courseDetailStatus === RequestStatus.NOT_FOUND && !isEditor) {
    return <NotFoundAlert />;
  }
  return (
    <div>
      {
        /* While V2 Editors are temporarily served from their own pages
      using url pattern containing /editor/,
      we shouldn't have the header and footer on these pages.
      This functionality will be removed in TNL-9591 */
      }
      {inProgress ?
        !isEditor && <Loading />
        : (!isEditor && (
          <Header
            number={courseNumber}
            org={courseOrg}
            title={courseTitle}
            contextId={courseId}
            containerProps={{
              size: 'fluid',
            }}
          />
        ))}
      {children}
      {!inProgress && !isEditor && <StudioFooterSlot />}
    </div>
  );
};

export default CourseAuthoringPage;
