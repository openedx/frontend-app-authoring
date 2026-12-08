import { useEffect, useState } from 'react';
import { useIsMutating, useMutationState } from '@tanstack/react-query';

import { COURSE_CREATOR_STATES } from '@src/constants';
import { useCreateOrRerunCourseStatus } from '@src/generic/data/apiHooks';
import { studioHomeQueryKeys, useStudioHomeData } from './data/apiHooks';
import { useCourseListUrlQuery } from './tabs-section/courses-tab/CourseListContext';

/** The status of the latest mutation with this key. */
const useLatestMutationStatus = (mutationKey: string[]) => {
  const statuses = useMutationState({ filters: { mutationKey }, select: (mutation) => mutation.state.status });
  return statuses[statuses.length - 1] ?? 'idle';
};

/**
 * Whether any Studio Home mutation (request course creator rights, dismiss a
 * rerun notification) is running, or the latest one of a kind failed.
 */
const useStudioHomeMutationsStatus = () => {
  const isPending = useIsMutating({ mutationKey: studioHomeQueryKeys.all }) > 0;
  const courseCreatorStatus = useLatestMutationStatus(studioHomeQueryKeys.requestCourseCreator());
  const deleteNotificationStatus = useLatestMutationStatus(studioHomeQueryKeys.deleteCourseNotification());
  return {
    isPending,
    isError: courseCreatorStatus === 'error' || deleteNotificationStatus === 'error',
  };
};

/**
 * The Studio Home data, plus what Studio Home derives from it.
 *
 * Library pages use it too, for `librariesV2Enabled` and the organizations a
 * library can be created in. It reloads the data each time a page using it is
 * shown, like the Redux code it replaces.
 */
const useStudioHome = () => {
  const {
    data: studioHomeData = {},
    isLoading: isLoadingPage,
    isError: isFailedLoadingPage,
  } = useStudioHomeData({ reloadOnMount: true });
  const createOrRerunStatus = useCreateOrRerunCourseStatus();
  const mutationsStatus = useStudioHomeMutationsStatus();
  const [showNewCourseContainer, setShowNewCourseContainer] = useState(false);

  // Close the "new course" form when the organization filter (`?org=`) changes.
  const courseListUrlQuery = useCourseListUrlQuery();
  useEffect(() => {
    setShowNewCourseContainer(false);
  }, [courseListUrlQuery]);

  const {
    optimizationEnabled,
    studioRequestEmail,
    courseCreatorStatus,
    librariesV2Enabled,
    showNewLibraryV2Button,
  } = studioHomeData;

  const isShowOrganizationDropdown = optimizationEnabled && courseCreatorStatus === COURSE_CREATOR_STATES.granted;
  const isShowEmailStaff = courseCreatorStatus === COURSE_CREATOR_STATES.disallowedForThisSite && !!studioRequestEmail;
  const hasAbilityToCreateNewCourse = courseCreatorStatus === COURSE_CREATOR_STATES.granted;
  const canCreateNewLibrary = !!librariesV2Enabled && !!showNewLibraryV2Button;
  const anyQueryIsPending = mutationsStatus.isPending || createOrRerunStatus.isPending;
  const anyQueryIsFailed = mutationsStatus.isError || createOrRerunStatus.isError;

  return {
    isLoadingPage,
    isFailedLoadingPage,
    studioHomeData,
    anyQueryIsFailed,
    isShowEmailStaff,
    anyQueryIsPending,
    showNewCourseContainer,
    isShowOrganizationDropdown,
    hasAbilityToCreateNewCourse,
    canCreateNewLibrary,
    setShowNewCourseContainer,
    librariesV2Enabled,
  };
};

export { useStudioHome };
