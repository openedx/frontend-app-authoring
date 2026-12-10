import {
  type MutableRefObject,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { useIntl } from '@edx/frontend-platform/i18n';
import { IconButton } from '@openedx/paragon';
import { ExpandLess, ExpandMore } from '@openedx/paragon/icons';

import { LoadingSpinner } from '@src/generic/Loading';
import type { Course } from '@src/studio-home/data/api';
import { useCompetencyAssociations } from '../CompetencyAssociationsContext';
import CourseOutlineSubtree from './CourseOutlineSubtree';
import messages from './messages';

export interface CourseRowProps {
  course: Course;
}

interface OutlineWrapperProps {
  hadFocusRef: MutableRefObject<boolean>;
  children: ReactNode;
}

/** Records into `hadFocusRef` whether focus was inside it when it unmounts. */
const OutlineWrapper = ({ hadFocusRef, children }: OutlineWrapperProps) => {
  const { isDeletingGroupOrRuleBoxOrCriterion } = useCompetencyAssociations();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const focusWasInsideWhenDeleteBegan = useRef(false);
  // Chromium drops focus to the body when a focused button becomes disabled, so a delete in flight may have cost
  // the outline its focus without a blur event. This runs in the commit that disables the button, before that.
  useLayoutEffect(() => {
    if (isDeletingGroupOrRuleBoxOrCriterion) {
      focusWasInsideWhenDeleteBegan.current = wrapperRef.current?.contains(document.activeElement) ?? false;
    }
  }, [isDeletingGroupOrRuleBoxOrCriterion]);
  // A layout-effect cleanup runs before React detaches the node, so `activeElement` still points inside it.
  useLayoutEffect(() => () => {
    const { activeElement } = document;
    hadFocusRef.current = (wrapperRef.current?.contains(activeElement) ?? false)
      || (focusWasInsideWhenDeleteBegan.current && activeElement === document.body);
  }, [hadFocusRef]);
  return (
    <div
      ref={wrapperRef}
      onFocus={() => {
        focusWasInsideWhenDeleteBegan.current = false;
      }}
    >
      {children}
    </div>
  );
};

/** CourseRow
 * One row of the competency management course search/browse list: a
 * course's title, plus a disclosure control that expands the row to show
 * its outline.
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
    status,
  } = useCompetencyAssociations();
  const [isExpanded, setIsExpanded] = useState(false);

  const isPending = status === 'pending';
  const isGroupArchived = isCourseGroupArchived(course.courseKey);
  // Status returns to 'pending' on a competency switch or a search/page change. A shown outline stays mounted
  // through that, so its expanded sections survive. The spinner is for an outline not yet mounted.
  const [isOutlineMounted, setIsOutlineMounted] = useState(false);
  const showsOutline = isExpanded && !isGroupArchived && (!isPending || isOutlineMounted);
  if (showsOutline !== isOutlineMounted) {
    setIsOutlineMounted(showsOutline);
  }
  const showsSpinner = isExpanded && isPending && !showsOutline;
  const showsArchivedMessage = isExpanded && !isPending && isGroupArchived;

  const messageRef = useRef<HTMLDivElement>(null);
  const outlineHadFocus = useRef(false);

  useEffect(() => {
    if (showsArchivedMessage) {
      if (outlineHadFocus.current) {
        messageRef.current?.focus();
      }
      outlineHadFocus.current = false;
    } else if (showsOutline || !isExpanded) {
      // A spinner may sit between the outline and the message, so the flag must outlive it.
      outlineHadFocus.current = false;
    }
  }, [showsArchivedMessage, showsOutline, isExpanded]);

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
          <div className="small" tabIndex={-1} ref={messageRef}>
            {intl.formatMessage(messages.archivedCourseRulesMessage)}
          </div>
        </div>
      )}
      {showsOutline && (
        <OutlineWrapper hadFocusRef={outlineHadFocus}>
          <CourseOutlineSubtree courseId={course.courseKey} />
        </OutlineWrapper>
      )}
    </div>
  );
};

export default CourseRow;
