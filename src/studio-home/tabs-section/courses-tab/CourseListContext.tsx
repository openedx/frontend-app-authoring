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
}

export const courseListParamsDefault: CourseListParams = {
  currentPage: 1,
  pageSize: 10,
  search: '',
  order: 'display_name',
  archivedOnly: undefined,
  activeOnly: undefined,
};

/** The orders the course list can be shown in. */
export const COURSE_LIST_ORDERS = ['display_name', '-display_name', '-created', 'created'];

interface CourseListContextData {
  params: CourseListParams;
  /** Whether the search, the course type or the order differ from the ones the list starts with. */
  isFiltered: boolean;
  updateParams: (update: Partial<CourseListParams>) => void;
  resetParams: () => void;
}

const CourseListContext = createContext<CourseListContextData | undefined>(undefined);

/** Read the course list parameters from the page URL. What the URL lacks (or gets wrong) comes from `defaults`. */
const paramsFromUrl = (searchParams: URLSearchParams, defaults: CourseListParams): CourseListParams => {
  const page = Number(searchParams.get('page'));
  const order = searchParams.get('order');
  return {
    ...defaults,
    currentPage: Number.isInteger(page) && page > 0 ? page : defaults.currentPage,
    search: searchParams.get('search')?.trim() ?? defaults.search,
    order: order && COURSE_LIST_ORDERS.includes(order) ? order : defaults.order,
    archivedOnly: searchParams.get('archived_only') === 'true' || undefined,
    activeOnly: searchParams.get('active_only') === 'true' || undefined,
  };
};

/** Write the course list parameters to the page URL, leaving out the ones that match `defaults`. */
const paramsToUrl = (
  searchParams: URLSearchParams,
  params: CourseListParams,
  defaults: CourseListParams,
): URLSearchParams => {
  const result = new URLSearchParams(searchParams);
  const setOrDelete = (key: string, value: string, isDefault: boolean) => {
    if (isDefault) {
      result.delete(key);
    } else {
      result.set(key, value);
    }
  };
  setOrDelete('search', params.search, params.search === defaults.search);
  setOrDelete('order', params.order, params.order === defaults.order);
  setOrDelete('archived_only', 'true', !params.archivedOnly);
  setOrDelete('active_only', 'true', !params.activeOnly);
  setOrDelete('page', String(params.currentPage), params.currentPage === defaults.currentPage);
  return result;
};

interface Props {
  children: React.ReactNode;
  /** Overrides of the default parameters, such as a bigger page size. Read once. */
  initialParams?: Partial<CourseListParams>;
  /**
   * Keep the parameters (all but the page size) in the query string of the page URL, as `search`, `order`,
   * `archived_only`, `active_only` and `page`, instead of in this component. The URL is then the only place
   * that holds them: a link to it shows the same list, and the filter controls follow it.
   */
  paramsInUrl?: boolean;
}

/**
 * Holds the course list parameters (filters, ordering, page) for the
 * `CoursesList` below it. Each page that shows a course list starts from the
 * defaults (or from its URL, with `paramsInUrl`), and with a freshly loaded
 * list. Each change of the parameters loads the list again.
 */
export const CourseListProvider = ({ children, initialParams, paramsInUrl = false }: Props) => {
  const defaultsRef = useRef({ ...courseListParamsDefault, ...initialParams });
  const [localParams, setLocalParams] = useState<CourseListParams>(defaultsRef.current);
  const [searchParams, setSearchParams] = useSearchParams();
  const urlParams = useMemo(() => paramsFromUrl(searchParams, defaultsRef.current), [searchParams]);
  const params = paramsInUrl ? urlParams : localParams;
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

  // `setSearchParams()` and the parameters it starts from change with each URL. Reading the latest
  // ones from a ref keeps the setters below stable, and safe to call from a debounced callback.
  const urlRef = useRef({ searchParams, setSearchParams, params });
  urlRef.current = { searchParams, setSearchParams, params };

  const setParams = useCallback((getNext: (prev: CourseListParams) => CourseListParams) => {
    if (paramsInUrl) {
      const { searchParams: current, setSearchParams: setCurrent, params: prev } = urlRef.current;
      setCurrent(paramsToUrl(current, getNext(prev), defaultsRef.current), { replace: true });
    } else {
      setLocalParams(getNext);
    }
    setChangeCount((count) => count + 1);
  }, [paramsInUrl]);

  const updateParams = useCallback((update: Partial<CourseListParams>) => {
    setParams((prev) => ({ ...prev, ...update }));
  }, [setParams]);

  const resetParams = useCallback(() => {
    setParams(() => defaultsRef.current);
  }, [setParams]);

  const isFiltered = (['search', 'order', 'archivedOnly', 'activeOnly'] as const)
    .some((key) => params[key] !== defaultsRef.current[key]);

  const value = useMemo(() => ({
    params,
    isFiltered,
    updateParams,
    resetParams,
  }), [params, isFiltered, updateParams, resetParams]);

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
 * The organization in the page URL (`?org=edX`, set by the organization
 * filter), which also filters the course list, as a query string.
 */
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
