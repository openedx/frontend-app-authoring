import { Suspense } from 'react';
import { useIntl } from '@openedx/frontend-base';
import { Icon, IconButton, useToggle } from '@openedx/paragon';
import { Search } from '@openedx/paragon/icons';
import { useMatches, useParams } from 'react-router-dom';

import AuthoringWidgetProviders from '@src/AuthoringWidgetProviders';
import { getAuthoringConfig } from '@src/config';
import { authoringCourseRole } from '@src/constants';
// The modal and the search UI load on first open, in a chunk of their own.
import SearchModal from '@src/search-modal/LazySearchModal';

import messages from './messages';

/** Where the button is rendered: the right side of the desktop header, or of the mobile header. */
export interface SearchButtonProps {
  mobile?: boolean;
}

/** The ID of the course whose page is shown, which the search is scoped to. `undefined` on other pages. */
const useCourseId = (): string | undefined => {
  const { courseId } = useParams();
  const onCoursePage = useMatches().some((match) => {
    const handle = match.handle as { roles?: unknown; } | undefined;
    return Array.isArray(handle?.roles) && handle.roles.includes(authoringCourseRole);
  });
  return onCoursePage ? courseId : undefined;
};

const SearchButtonContent = ({ mobile }: SearchButtonProps) => {
  const intl = useIntl();
  const courseId = useCourseId();
  const [isOpen, open, close] = useToggle(false);

  // The modal is mounted only while open, so each open starts a fresh search. A closed Paragon modal renders nothing
  // anyway. The modal's focus lock moves focus to the search field, closes the modal on Escape, and returns focus to
  // the button.
  return (
    <>
      <IconButton
        id={mobile ? 'studio-mobile-search-button' : 'studio-search-button'}
        src={Search}
        iconAs={Icon}
        alt={intl.formatMessage(messages.searchButton)}
        onClick={open}
      />
      {isOpen && (
        <Suspense fallback={null}>
          <SearchModal courseId={courseId} isOpen onClose={close} />
        </Suspense>
      )}
    </>
  );
};

/**
 * The Studio header's search button, when Meilisearch is enabled. It opens the content search, scoped to the course on
 * a course's pages, and across everything elsewhere.
 */
export const SearchButton = ({ mobile }: SearchButtonProps) => {
  if (!getAuthoringConfig().MEILISEARCH_ENABLED) {
    return null;
  }
  return (
    <AuthoringWidgetProviders>
      <SearchButtonContent mobile={mobile} />
    </AuthoringWidgetProviders>
  );
};
