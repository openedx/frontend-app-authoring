import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';

import { studioHomeQueryKeys, useStudioHomeCoursesV2 } from '@src/studio-home/data/apiHooks';

/** The filters, ordering and page of the course list. */
export interface CourseListParams {
  currentPage: number;
  pageSize: number;
  search: string;
  order: string;
  archivedOnly?: boolean;
  activeOnly?: boolean;
  /** Whether the user changed the filters, search or page (the list then stays on screen while it reloads). */
  isFiltered: boolean;
  cleanFilters: boolean;
}

export const courseListParamsDefault: CourseListParams = {
  currentPage: 1,
  pageSize: 10,
  search: '',
  order: 'display_name',
  archivedOnly: undefined,
  activeOnly: undefined,
  isFiltered: false,
  cleanFilters: false,
};

interface CourseListContextData {
  params: CourseListParams;
  updateParams: (update: Partial<CourseListParams>) => void;
  resetParams: () => void;
}

const CourseListContext = createContext<CourseListContextData | undefined>(undefined);

interface Props {
  children: React.ReactNode;
  /** Overrides of the default parameters, such as a bigger page size. Read once. */
  initialParams?: Partial<CourseListParams>;
}

/**
 * Holds the course list parameters (filters, ordering, page) for the
 * `CoursesList` below it. Each page that shows a course list starts from the
 * defaults, and with a freshly loaded list. Each change of the parameters
 * loads the list again.
 */
export const CourseListProvider = ({ children, initialParams }: Props) => {
  const initialParamsRef = useRef({ ...courseListParamsDefault, ...initialParams });
  const [params, setParams] = useState<CourseListParams>(initialParamsRef.current);
  // Counts the times the parameters were set, since each one reloads the list.
  const [changeCount, setChangeCount] = useState(0);
  const queryClient = useQueryClient();

  useEffect(() => {
    // Like the Redux code this replaces, reload the course list each time a page showing it is
    // opened (a course may have been renamed or created since), and each time its parameters are
    // set, also to values whose page was shown before. Cached pages stay on screen meanwhile.
    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    queryClient.invalidateQueries({ queryKey: studioHomeQueryKeys.allCoursesV2() }, { cancelRefetch: false });
  }, [changeCount]);

  const updateParams = useCallback((update: Partial<CourseListParams>) => {
    setParams((prev) => ({ ...prev, ...update }));
    setChangeCount((count) => count + 1);
  }, []);

  const resetParams = useCallback(() => {
    setParams(initialParamsRef.current);
    setChangeCount((count) => count + 1);
  }, []);

  const value = useMemo(() => ({ params, updateParams, resetParams }), [params, updateParams, resetParams]);

  return (
    <CourseListContext.Provider value={value}>
      {children}
    </CourseListContext.Provider>
  );
};

export const useCourseListParams = (): CourseListContextData => {
  const ctx = useContext(CourseListContext);
  if (ctx === undefined) {
    /* istanbul ignore next */
    throw new Error('useCourseListParams() was used in a component without a <CourseListProvider> ancestor.');
  }
  return ctx;
};

/**
 * The parameters of the page URL (such as `?org=edX`, set by the organization
 * filter) that also filter the course list, as a query string.
 */
export const useCourseListUrlQuery = () => {
  const [searchParams] = useSearchParams();
  const courseListQuery = new URLSearchParams();
  for (const key of ['org', 'search', 'order', 'active_only', 'archived_only', 'page']) {
    if (searchParams.has(key)) {
      courseListQuery.set(key, searchParams.get(key)!);
    }
  }
  const queryString = courseListQuery.toString();
  return queryString ? `?${queryString}` : '';
};

/**
 * Load the page of courses that the current `CourseListProvider` parameters
 * (and the page URL) ask for. While a new page loads, the previous one stays
 * as `data`.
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
