import { useSearchParams } from 'react-router-dom';

import { useCourseListParams } from '@src/generic/course-list';
import { useStudioHomeCoursesV2 } from '@src/studio-home/data/apiHooks';

/** The organization filter in the page URL, as a query string. */
export const useCourseListUrlQuery = () => {
  const [searchParams] = useSearchParams();
  const org = searchParams.get('org');
  return org === null ? '' : `?${new URLSearchParams({ org }).toString()}`;
};

/**
 * Load the page of courses that the current `CourseListProvider` parameters
 * (and the organization in the page URL) ask for. While a new page loads, the
 * previous one stays as `data`.
 */
export const useCourseList = () => {
  const { params } = useCourseListParams();
  const urlQuery = useCourseListUrlQuery();
  return useStudioHomeCoursesV2(
    {
      page: params.currentPage,
      pageSize: params.pageSize,
      search: params.search,
      order: params.order,
      archivedOnly: params.archivedOnly,
      activeOnly: params.activeOnly,
    },
    {
      urlQuery,
      keepPreviousData: true,
    },
  );
};
