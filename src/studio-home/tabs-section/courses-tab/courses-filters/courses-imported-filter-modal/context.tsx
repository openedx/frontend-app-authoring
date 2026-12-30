import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useMigrationInfo } from '@src/library-authoring/data/apiHooks';
import { useLibraryContext } from '@src/library-authoring/common/context/LibraryContext';
import { type Course } from '@src/studio-home/data/api';
import { CourseListProvider, useCourseListParams } from '@src/generic/course-list';
import { useCourseList } from '../../CourseListContext';

export interface CourseImportFilterContextType {
  processedMigrationInfo: Record<string, string[]>;
  hidePreviouslyImportedCourses: boolean;
  setHidePreviouslyImportedCourses: React.Dispatch<React.SetStateAction<boolean>>;
  filteredCourses: Course[];
}

export const CourseImportFilterContext = createContext<CourseImportFilterContextType | undefined>(undefined);

interface Props {
  children: ReactNode;
  handleSelect?: (courseId: string) => void;
  selectedCourseId?: string;
}

const PAGE_SIZE = 500;

const CourseImportFilterContextProvider = ({ handleSelect, selectedCourseId, children }: Props) => {
  const { libraryId } = useLibraryContext();
  const [hidePreviouslyImportedCourses, setHidePreviouslyImportedCourses] = useState(true);
  const { data: courseListData, isFetching: isCourseListLoading } = useCourseList();
  const courses = courseListData?.results.courses;
  const numPages = courseListData?.numPages ?? 0;
  const { params: { currentPage }, updateParams } = useCourseListParams();
  const allVisibleCourseIds = courses?.map(item => item.courseKey) || [];
  const {
    data: migrationInfoData,
    isPending,
  } = useMigrationInfo(allVisibleCourseIds, allVisibleCourseIds.length > 0);

  const processedMigrationInfo: Record<string, string[]> = useMemo(() => {
    const result = {};
    if (migrationInfoData) {
      for (const libraries of Object.values(migrationInfoData)) {
        // The map key in `migrationInfoData` is in camelCase.
        // In the processed map, we use the key in its original form.
        if (libraries.length !== 0) {
          result[libraries[0]?.sourceKey] = libraries.map(item => item.targetKey);
        }
      }
    }
    return result;
  }, [migrationInfoData]);

  const filteredCourses: Course[] = useMemo(() =>
    (hidePreviouslyImportedCourses && libraryId
      ? courses?.filter(course => !processedMigrationInfo[course.courseKey]?.includes(libraryId))
      : courses) || [], [hidePreviouslyImportedCourses, libraryId, processedMigrationInfo, courses]);

  useEffect(() => {
    // Filter the courses based on selected course id and handle the selection change
    if (
      !isCourseListLoading && !isPending
      && filteredCourses.findIndex(course => course.courseKey === selectedCourseId) === -1
    ) {
      handleSelect?.('');
    }
  }, [filteredCourses, selectedCourseId, handleSelect, isCourseListLoading, isPending]);

  // istanbul ignore next
  useEffect(() => {
    // HACK: If there are no courses that were not imported in the current page, then we need to fetch
    // the next page of courses.
    // FIXME: This workaround causes page flicker when the next page has also has no courses that were not imported.
    if ((numPages > currentPage) && filteredCourses.length === 0 && !isCourseListLoading) {
      updateParams({ currentPage: currentPage + 1 });
    }
  }, [
    numPages,
    currentPage,
    filteredCourses,
    isCourseListLoading,
    updateParams,
  ]);

  const value = useMemo(() => ({
    processedMigrationInfo,
    hidePreviouslyImportedCourses,
    setHidePreviouslyImportedCourses,
    filteredCourses,
  }), [processedMigrationInfo, hidePreviouslyImportedCourses, setHidePreviouslyImportedCourses, filteredCourses]);

  return (
    <CourseImportFilterContext.Provider value={value}>
      {children}
    </CourseImportFilterContext.Provider>
  );
};

/**
 * Filters the course list below it (a `CoursesList`) to hide the courses
 * already imported into the current library. It loads courses in big pages
 * (to avoid pages where every course was already imported), and keeps its
 * filters to itself instead of in the page URL.
 */
export const CourseImportFilterProvider = (props: Props) => (
  <CourseListProvider initialParams={{ pageSize: PAGE_SIZE }}>
    <CourseImportFilterContextProvider {...props} />
  </CourseListProvider>
);

export const useCourseImportFilter = () => useContext(CourseImportFilterContext);
