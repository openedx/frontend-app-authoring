/* istanbul ignore file */
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { act } from '@testing-library/react';

import { getCourseOutlineInfo, getUnitPageChildren, getVerticalData } from './api';
import { courseUnitQueryKeys } from './apiHooks';

/**
 * Fetch a query into the cache, then let the components that read it re-render.
 * (React Query tells them about the new data in a timeout of its own.)
 */
const loadQuery = async <T>(queryClient: QueryClient, queryKey: QueryKey, queryFn: () => Promise<T>) => {
  const data = await queryClient.fetchQuery({ queryKey, queryFn });
  await act(() =>
    new Promise((resolve) => {
      setTimeout(resolve, 0);
    })
  );
  return data;
};

/**
 * For tests: load the unit data (from the mocked API) into the query cache, as the unit page
 * does. Components that read it then render it right away, and the ones already rendered
 * update. Call it again after changing the API mock to see the new data.
 */
export const loadCourseSectionVertical = (queryClient: QueryClient, unitId: string) =>
  loadQuery(queryClient, courseUnitQueryKeys.sectionVertical(unitId), () => getVerticalData(unitId));

/**
 * For tests: load the children of the unit page's container into the query cache.
 * See `loadCourseSectionVertical()`.
 */
export const loadCourseVerticalChildren = (queryClient: QueryClient, unitId: string, isSplitTestType = false) =>
  loadQuery(
    queryClient,
    courseUnitQueryKeys.childrenAs(unitId, isSplitTestType),
    () => getUnitPageChildren(unitId, isSplitTestType),
  );

/**
 * For tests: load the course outline of the "Move" modal into the query cache.
 * See `loadCourseSectionVertical()`.
 */
export const loadCourseOutlineInfo = (queryClient: QueryClient, courseId: string) =>
  loadQuery(queryClient, courseUnitQueryKeys.courseOutlineInfo(courseId), () => getCourseOutlineInfo(courseId));
