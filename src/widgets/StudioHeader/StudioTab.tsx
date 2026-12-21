import type { ReactNode } from 'react';
import { NavLink } from '@openedx/paragon';
import { getLinkProps, resolveRouteByRole, useIntl } from '@openedx/frontend-base';
import { useMatches } from 'react-router-dom';

import messages from './messages';

/** Whether a matched route carries one of `roles`. A parent route's roles count for its children. */
const useAnyRoleMatched = (roles: string[]) => {
  const matches = useMatches();
  return matches.some((match) => {
    const handle = match.handle as { roles?: unknown; } | undefined;
    return Array.isArray(handle?.roles) && handle.roles.some((role) => roles.includes(role));
  });
};

export interface StudioTabProps {
  /** The element's `id`, a stable hook for tests and styles. */
  id: string;
  label: ReactNode;
  /** Where the tab goes: a route role. The tab renders nothing when the role does not resolve. */
  role: string;
  /** The route roles of the tab's section. The tab is current while a route carrying one of them is matched. */
  sectionRoles: string[];
  /** Open the destination in a new tab. */
  newTab?: boolean;
}

/**
 * A top-level Studio tab, rendered as the shell's own navigation links are (Paragon's `NavLink`), so it looks like any
 * other primary link in the shell's header.
 *
 * Unlike the shell's `LinkMenuItem`, which is current only on its exact URL, a tab is current for its whole section:
 * "Courses" on Studio home and on every page of a course. Once frontend-base's `LinkMenuItem` takes the section's roles
 * itself, this becomes a thin wrapper around it.
 */
const StudioTab = ({
  id,
  label,
  role,
  sectionRoles,
  newTab = false,
}: StudioTabProps) => {
  const intl = useIntl();
  const isCurrent = useAnyRoleMatched(sectionRoles);
  const destination = resolveRouteByRole(role);
  if (!destination) {
    return null;
  }

  return (
    <NavLink
      {...getLinkProps(destination.url)}
      id={id}
      active={isCurrent}
      aria-current={isCurrent ? 'page' : undefined}
      target={newTab ? '_blank' : undefined}
      rel={newTab ? 'noopener noreferrer' : undefined}
    >
      {label}
      {newTab && <span className="sr-only">{' '}{intl.formatMessage(messages.opensInNewTab)}</span>}
    </NavLink>
  );
};

export default StudioTab;
