import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { SearchField } from '@openedx/paragon';
import { debounce } from 'lodash';
import { useIntl } from '@edx/frontend-platform/i18n';

import { LoadingSpinner } from '@src/generic/Loading';
import CoursesTypesFilterMenu from './courses-types-filter-menu';
import CoursesOrderFilterMenu from './courses-order-filter-menu';
import './index.scss';
import messages from './messages';
import { CourseImportFilter } from './courses-imported-filter-modal';
import { type CourseListParams, useCourseListParams } from '../CourseListContext';

/** The parameters that each item of the course type and order menus sets. */
const menuItemParams: Record<string, Partial<CourseListParams>> = {
  archivedCourses: { archivedOnly: true, activeOnly: undefined },
  activeCourses: { activeOnly: true, archivedOnly: undefined },
  allCourses: { archivedOnly: undefined, activeOnly: undefined },
  azCourses: { order: 'display_name' },
  zaCourses: { order: '-display_name' },
  newestCourses: { order: '-created' },
  oldestCourses: { order: 'created' },
};

/* regex to check if a string has only whitespace
  example "    "
*/
const regexOnlyWhiteSpaces = /^\s+$/;

interface Props {
  onSubmitSearchField?: () => void;
  isLoading?: boolean;
}

const CoursesFilters = ({
  onSubmitSearchField,
  isLoading,
}: Props) => {
  const { params, updateParams } = useCourseListParams();
  const {
    order,
    search,
    activeOnly,
    archivedOnly,
  } = params;
  // What was typed, which may have spaces around it that the `search` parameter lacks.
  const [inputSearchValue, setInputSearchValue] = useState(search);

  const intl = useIntl();

  // Follow the search when something else changes it (the filters were cleared, or the URL changed).
  useEffect(() => {
    setInputSearchValue((current) => (current.trim() === search ? current : search));
  }, [search]);

  let selectedType = 'allCourses';
  if (archivedOnly) {
    selectedType = 'archivedCourses';
  } else if (activeOnly) {
    selectedType = 'activeCourses';
  }
  const selectedOrder = ['azCourses', 'zaCourses', 'newestCourses', 'oldestCourses']
    .find((item) => menuItemParams[item].order === order);

  const handleMenuFilterItemSelected = (filterType: string | number) => {
    updateParams({ currentPage: 1, ...menuItemParams[filterType] });
  };

  // The debounced callback must not change with each search, or the search field would call it again.
  const searchRef = useRef(search);
  searchRef.current = search;

  const handleSearchCoursesDebounced = useMemo(() =>
    debounce((searchValueDebounced: string) => {
      const valueFormatted = searchValueDebounced.trim();
      const hasOnlySpaces = regexOnlyWhiteSpaces.test(searchValueDebounced);

      if (valueFormatted !== searchRef.current && !hasOnlySpaces) {
        updateParams({ currentPage: 1, search: valueFormatted });
      }

      setInputSearchValue(searchValueDebounced);
    }, 400), [updateParams]);

  // A search still waiting when the list goes away must not run: it could change the URL of the next page.
  useEffect(() => () => handleSearchCoursesDebounced.cancel(), [handleSearchCoursesDebounced]);

  return (
    <div className="d-flex">
      <div className="d-flex flex-row">
        <SearchField
          onSubmit={onSubmitSearchField}
          onChange={handleSearchCoursesDebounced}
          value={inputSearchValue}
          className="mr-4"
          data-testid="input-filter-courses-search"
          placeholder={intl.formatMessage(messages.coursesSearchPlaceholder)}
        />
        {isLoading && (
          <span className="search-field-loading" data-testid="loading-search-spinner">
            <LoadingSpinner size="sm" />
          </span>
        )}
      </div>

      <CoursesTypesFilterMenu selectedValue={selectedType} onItemMenuSelected={handleMenuFilterItemSelected} />
      <CoursesOrderFilterMenu selectedValue={selectedOrder} onItemMenuSelected={handleMenuFilterItemSelected} />
      <CourseImportFilter />
    </div>
  );
};

export default CoursesFilters;
