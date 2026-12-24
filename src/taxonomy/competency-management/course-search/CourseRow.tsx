import { useEffect, useRef, useState } from 'react';

import { useIntl } from '@edx/frontend-platform/i18n';
import { IconButton } from '@openedx/paragon';
import { ExpandLess, ExpandMore } from '@openedx/paragon/icons';

import { LoadingSpinner } from '@src/generic/Loading';
import type { Course } from '@src/studio-home/data/api';
import { useCompetencyAssociations } from '../CompetencyAssociationsContext';
import { focusAfterDialogCloses } from '../utils';
import CourseOutlineSubtree from './CourseOutlineSubtree';
import messages from './messages';

export interface CourseRowProps {
  course: Course;
}

/** CourseRow
 * One row of the competency management course search/browse list: a
 * course's title, plus a disclosure control that expands the row to show
 * a spinner, the archived-rules message, or its outline.
 *
 * The row's title carries no click behavior of its own - only the
 * disclosure control toggles anything, and this row is navigation-only,
 * never an association target for the active competency.
 */
const CourseRow = ({ course }: CourseRowProps) => {
  const intl = useIntl();
  const {
    notifyCourseExpanded,
    isCourseGroupArchived,
    keyboardFocusRequest,
    consumeKeyboardFocusRequest,
    status,
  } = useCompetencyAssociations();
  const [isExpanded, setIsExpanded] = useState(false);

  const isPending = status === 'pending';
  const isGroupArchived = isCourseGroupArchived(course.courseKey);
  // `status` returns to 'pending' on a competency switch. A shown outline stays mounted through it, so its expanded
  // sections survive; the spinner is only for an outline not yet mounted. A search or page change usually unmounts
  // the rows behind the list's spinner, but when the new list is already cached, a row still listed stays mounted and
  // keeps its outline the same way.
  const [isOutlineMounted, setIsOutlineMounted] = useState(false);
  const showsOutline = isExpanded && !isGroupArchived && (!isPending || isOutlineMounted);
  if (showsOutline !== isOutlineMounted) {
    setIsOutlineMounted(showsOutline);
  }
  const showsSpinner = isExpanded && isPending && !showsOutline;
  const showsArchivedMessage = isExpanded && !isPending && isGroupArchived;

  const messageRef = useRef<HTMLDivElement>(null);
  // A chip removal that archives the course leaves its focus request for this row, because the subsection row that
  // would take it went with the outline. A delete from elsewhere leaves no such request, so focus stays where it is.
  const takesKeyboardFocus = showsArchivedMessage
    && keyboardFocusRequest?.kind === 'subsection'
    && keyboardFocusRequest.courseKey === course.courseKey;
  useEffect(() => {
    if (takesKeyboardFocus) {
      focusAfterDialogCloses(() => messageRef.current?.focus());
      consumeKeyboardFocusRequest();
    }
  }, [takesKeyboardFocus, consumeKeyboardFocusRequest]);

  const toggleLabel = isExpanded
    ? intl.formatMessage(messages.collapseRowButtonLabel)
    : intl.formatMessage(messages.expandRowButtonLabel);

  const handleToggle = () => {
    // Not a functional state updater: React may call one twice, and
    // `notifyCourseExpanded` sets another component's state.
    const willExpand = !isExpanded;
    if (willExpand) {
      notifyCourseExpanded(course.courseKey);
    }
    setIsExpanded(willExpand);
  };

  return (
    <div className="course-search-browse__group course-search-browse__group--course">
      <div className="course-search-browse__course-row d-flex align-items-center">
        <IconButton
          src={isExpanded ? ExpandLess : ExpandMore}
          alt={toggleLabel}
          aria-label={toggleLabel}
          aria-expanded={isExpanded}
          size="sm"
          onClick={handleToggle}
        />
        <div className="course-search-browse__course-title ml-2">{course.displayName}</div>
      </div>
      {showsSpinner && (
        <div className="course-search-browse__outline pt-2">
          <LoadingSpinner size="sm" />
        </div>
      )}
      {showsArchivedMessage && (
        <div className="course-search-browse__outline pt-2">
          {
            /* A status, because Orca reads a focused plain div one visual line at a time, but from release 47.4
              reads a focused status in full. `aria-live="off"` means the status is not a live region: the message
              must not be announced when it appears. It is a Tab stop because nothing else in the expanded row takes
              focus: otherwise Tab would go from the disclosure control straight past the message. */
          }
          <div className="small" role="status" aria-live="off" tabIndex={0} ref={messageRef}>
            {intl.formatMessage(messages.archivedCourseRulesMessage)}
          </div>
        </div>
      )}
      {showsOutline && <CourseOutlineSubtree courseId={course.courseKey} />}
    </div>
  );
};

export default CourseRow;
