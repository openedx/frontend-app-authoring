import React from 'react';
import { useMatches } from 'react-router-dom';

import NotFoundAlert from './generic/NotFoundAlert';
import { RequestStatus } from './data/constants';
import Loading from './generic/Loading';
import { useCourseAuthoringContext } from './CourseAuthoringContext';
import { authoringEditorRole } from './constants';

interface Props {
  children?: React.ReactNode;
}

/**
 * Whether the page shown is a full-page editor, meaning a matched route carries the editor role. A full-page editor
 * shows neither the course's spinner nor its not-found alert. This reads the route matches rather than the shell's
 * active roles, because those are set after a render.
 */
const useIsEditor = () =>
  useMatches().some((match) => {
    const handle = match.handle as { roles?: unknown; } | undefined;
    return Array.isArray(handle?.roles) && handle.roles.includes(authoringEditorRole);
  });

const CourseAuthoringPage = ({ children }: Props) => {
  const { courseDetailStatus } = useCourseAuthoringContext();
  const inProgress = courseDetailStatus === RequestStatus.IN_PROGRESS || courseDetailStatus === RequestStatus.PENDING;
  const isEditor = useIsEditor();

  if (courseDetailStatus === RequestStatus.NOT_FOUND && !isEditor) {
    return <NotFoundAlert />;
  }
  return (
    <div>
      {inProgress && !isEditor && <Loading />}
      {children}
    </div>
  );
};

export default CourseAuthoringPage;
