import { Link } from 'react-router-dom';

export interface ContextBarIdentityProps {
  /** Where the block leads: the router path of the course outline, or of the library's home. */
  to: string;
  /** The first line, in small capitals: org, number and run for a course; org and slug for a library. */
  keyLine: string;
  /** The second line, in bold: the course's or the library's title. */
  title: string;
  /** The link's accessible name, if it should not be its text. */
  ariaLabel?: string;
}

/**
 * The left of the bar: what is being edited, linking to its home page. The title stays on one line, cut with an
 * ellipsis, and carries its full text in `title`.
 *
 * The `data-testid`s are kept from the legacy header's lock-up, which the end-to-end suite waits for.
 */
const ContextBarIdentity = ({
  to,
  keyLine,
  title,
  ariaLabel,
}: ContextBarIdentityProps) => (
  <Link
    to={to}
    aria-label={ariaLabel}
    className="authoring-context-bar__identity overflow-hidden text-gray-800"
    data-testid="course-lock-up-block"
  >
    <span className="d-block small text-uppercase text-truncate" data-testid="course-org-number">{keyLine}</span>
    <span className="d-block font-weight-bold text-truncate" data-testid="course-title" title={title}>{title}</span>
  </Link>
);

export default ContextBarIdentity;
