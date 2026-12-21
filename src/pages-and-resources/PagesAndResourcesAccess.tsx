import { Outlet } from 'react-router-dom';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import { useCourseUserPermissions } from '@src/authz/hooks';
import { getPagesAndResourcesPermissions } from '@src/authz/permissionHelpers';
import PermissionDeniedAlert from '@src/generic/PermissionDeniedAlert';

const PagesAndResourcesAccess = () => {
  const { courseId } = useCourseAuthoringContext();
  const {
    isLoading,
    canViewPagesAndResources,
    canManagePagesAndResources,
  } = useCourseUserPermissions(courseId, getPagesAndResourcesPermissions(courseId));

  // The page's one `<main>`, until the page under this guard renders its own.
  if (isLoading) {
    return <main />;
  }

  if (!canViewPagesAndResources && !canManagePagesAndResources) {
    return (
      <main>
        <PermissionDeniedAlert />
      </main>
    );
  }

  return <Outlet />;
};

export default PagesAndResourcesAccess;
