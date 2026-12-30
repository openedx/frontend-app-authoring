import { useIntl } from '@edx/frontend-platform/i18n';
import { Form, Pagination } from '@openedx/paragon';

import { CardItem, type CardItemProps } from '@src/generic/card-item';
import messages from './messages';

type CourseCard =
  & Pick<
    CardItemProps,
    'displayName' | 'org' | 'number' | 'lmsLink' | 'rerunLink' | 'subtitleBeforeWidget'
  >
  & {
    id: string;
    run: string;
    url?: string;
  };

interface CourseCardListProps {
  courses: CourseCard[];
  numPages?: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  paginationLabel?: string;
  selectedId?: string;
  onSelect?: (id: string) => void;
  selectionLabel?: string;
  showRerunLink?: boolean;
}

export const CourseCardList = ({
  courses,
  numPages = 0,
  currentPage,
  onPageChange,
  paginationLabel,
  selectedId,
  onSelect,
  selectionLabel,
  showRerunLink = false,
}: CourseCardListProps) => {
  const intl = useIntl();
  const cards = courses.map(({ id, url, ...cardProps }) => (
    <CardItem
      key={id}
      courseKey={id}
      itemId={id}
      {...cardProps}
      url={url ?? ''}
      onClick={onSelect ? () => onSelect(id) : undefined}
      selectMode={onSelect ? 'single' : undefined}
      selectPosition={onSelect ? 'card' : undefined}
      isSelected={Boolean(onSelect) && selectedId === id}
      showRerunLink={showRerunLink}
    />
  ));

  return (
    <>
      {onSelect ?
        (
          <Form.RadioSet
            name="select-courses"
            value={selectedId}
            onChange={(event) => onSelect(event.target.value)}
            aria-label={selectionLabel ?? intl.formatMessage(messages.selectionLabel)}
          >
            {cards}
          </Form.RadioSet>
        ) :
        cards}
      {numPages > 1 && (
        <Pagination
          className="d-flex justify-content-center w-100"
          paginationLabel={paginationLabel ?? intl.formatMessage(messages.paginationLabel)}
          pageCount={numPages}
          currentPage={currentPage}
          onPageSelect={onPageChange}
        />
      )}
    </>
  );
};
