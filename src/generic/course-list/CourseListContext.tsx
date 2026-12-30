import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useSearchParams } from 'react-router-dom';

/** The orders the course list can be shown in. */
export const COURSE_LIST_ORDERS = ['display_name', '-display_name', '-created', 'created'] as const;

/** The filters, ordering and page of the course list. */
export interface CourseListParams {
  currentPage: number;
  pageSize: number;
  search: string;
  order: typeof COURSE_LIST_ORDERS[number];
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

interface CourseListContextData {
  params: CourseListParams;
  /** Whether the search, the course type or the order differ from the ones the list starts with. */
  isFiltered: boolean;
  updateParams: (update: Partial<CourseListParams>) => void;
  resetParams: () => void;
  /** Bumped whenever the parameters are set, even to equal values, so the v2 list reloads. */
  paramsVersion: number;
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
    order: COURSE_LIST_ORDERS.find(candidate => candidate === order) ?? defaults.order,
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
  /** Keep all parameters except the page size in the page URL instead of local state. */
  paramsInUrl?: boolean;
}

/** Holds the course list parameters for the course list below it, in local state or the page URL. */
export const CourseListProvider = ({ children, initialParams, paramsInUrl = false }: Props) => {
  const defaultsRef = useRef({ ...courseListParamsDefault, ...initialParams });
  const [localParams, setLocalParams] = useState<CourseListParams>(defaultsRef.current);
  const [searchParams, setSearchParams] = useSearchParams();
  const urlParams = useMemo(() => paramsFromUrl(searchParams, defaultsRef.current), [searchParams]);
  const params = paramsInUrl ? urlParams : localParams;
  const [paramsVersion, setParamsVersion] = useState(0);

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
    setParamsVersion((count) => count + 1);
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
    paramsVersion,
  }), [params, isFiltered, updateParams, resetParams, paramsVersion]);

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
