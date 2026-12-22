import { useIntl } from '@openedx/frontend-base';

import {
  useCourseRerunData,
  useCreateOrRerunCourseStatus,
  useOrganizationListData,
} from '@src/generic/data/apiHooks';

const useCourseRerun = (courseId) => {
  const intl = useIntl();
  const { data: courseRerunData } = useCourseRerunData(courseId);
  const { isLoading: isLoadingOrganizations } = useOrganizationListData();
  const { isPending: isSaving, isError: isSavingFailed } = useCreateOrRerunCourseStatus();

  const {
    displayName = '',
    org = '',
    run = '',
    number = '',
  } = courseRerunData || {};
  const originalCourseData = `${org} ${number} ${run}`;
  const initialFormValues = {
    displayName,
    org,
    number,
    run: '',
  };

  return {
    intl,
    displayName,
    isLoadingOrganizations,
    isSaving,
    isSavingFailed,
    initialFormValues,
    originalCourseData,
  };
};

export { useCourseRerun };
