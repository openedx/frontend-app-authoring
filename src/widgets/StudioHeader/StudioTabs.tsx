import { LinkMenuItem, resolveRouteByRole, useIntl } from '@openedx/frontend-base';

import AuthoringWidgetProviders from '@src/AuthoringWidgetProviders';
import {
  authoringCourseRole,
  authoringLibraryRole,
  authoringTaxonomyRole,
  studioHomeRole,
  studioLibrariesRole,
  studioTaxonomiesRole,
} from '@src/constants';
import { getAuthoringConfig } from '@src/config';
import { useUserPermissions } from '@src/authz/data/apiHooks';
import { getViewTeamPermissions } from '@src/authz/permissionHelpers';
// Not from `@src/data/apiHooks`, which would load lodash, the search client and more with the header on every page.
import { useWaffleFlags } from '@src/data/waffleFlags';
import { useStudioHomeData } from '@src/studio-home/data/apiHooks';

import StudioLogo from './StudioLogo';
import messages from './messages';

/** The Admin Console's route role. It belongs to another app, so it is spelled out here. */
const adminConsoleRole = 'org.openedx.frontend.role.adminConsole';

/** Where a tab is rendered: the desktop header's primary links, or the mobile menu. */
export interface StudioTabWidgetProps {
  mobile?: boolean;
}

/**
 * The tab's `id`: `studio-tab-<name>` on desktop, `studio-mobile-tab-<name>` in the mobile menu.
 */
const tabId = (name: string, mobile?: boolean) => (mobile ? `studio-mobile-tab-${name}` : `studio-tab-${name}`);

export const StudioLogoWidget = () => (
  <AuthoringWidgetProviders>
    <StudioLogo />
  </AuthoringWidgetProviders>
);

/** Studio home's course list. Current there and on every page of a course. */
export const CoursesTab = ({ mobile }: StudioTabWidgetProps) => {
  const intl = useIntl();
  return (
    <AuthoringWidgetProviders>
      <LinkMenuItem
        variant="navLink"
        id={tabId('courses', mobile)}
        label={intl.formatMessage(messages.coursesTab)}
        role={studioHomeRole}
        sectionRoles={[studioHomeRole, authoringCourseRole]}
      />
    </AuthoringWidgetProviders>
  );
};

const LibrariesTabContent = ({ mobile }: StudioTabWidgetProps) => {
  const intl = useIntl();
  // Studio home and the library pages make the same query, so this one shares their cache.
  const { data: studioHomeData } = useStudioHomeData();
  if (!studioHomeData?.librariesV2Enabled) {
    return null;
  }
  return (
    <LinkMenuItem
      variant="navLink"
      id={tabId('libraries', mobile)}
      label={intl.formatMessage(messages.librariesTab)}
      role={studioLibrariesRole}
      sectionRoles={[studioLibrariesRole, authoringLibraryRole]}
    />
  );
};

/** Studio home's library list, when libraries are enabled. Current there and on every page of a library. */
export const LibrariesTab = ({ mobile }: StudioTabWidgetProps) => (
  <AuthoringWidgetProviders>
    <LibrariesTabContent mobile={mobile} />
  </AuthoringWidgetProviders>
);

/** The taxonomy list, when the taxonomy pages are enabled. Current there and on every page of a taxonomy. */
export const TaxonomiesTab = ({ mobile }: StudioTabWidgetProps) => {
  const intl = useIntl();
  if (!getAuthoringConfig().ENABLE_TAGGING_TAXONOMY_PAGES) {
    return null;
  }
  return (
    <AuthoringWidgetProviders>
      <LinkMenuItem
        variant="navLink"
        id={tabId('taxonomies', mobile)}
        label={intl.formatMessage(messages.taxonomiesTab)}
        role={studioTaxonomiesRole}
        sectionRoles={[studioTaxonomiesRole, authoringTaxonomyRole]}
      />
    </AuthoringWidgetProviders>
  );
};

const AdminTabContent = ({ mobile }: StudioTabWidgetProps) => {
  const intl = useIntl();
  // Shown only with the authz waffle flag on, and only to users who can view the team of some course or library.
  const { enableAuthzCourseAuthoring } = useWaffleFlags();
  const { data: viewTeamPermissions } = useUserPermissions(getViewTeamPermissions(), enableAuthzCourseAuthoring);
  if (!viewTeamPermissions?.canViewCourseTeam && !viewTeamPermissions?.canViewLibraryTeam) {
    return null;
  }
  // Opens in a new tab. The Admin Console does not show the Studio chrome yet, so following the link in place would
  // leave the user with no way back.
  return (
    <LinkMenuItem
      variant="navLink"
      id={tabId('admin', mobile)}
      label={intl.formatMessage(messages.adminTab)}
      role={adminConsoleRole}
      sectionRoles={[adminConsoleRole]}
      target="_blank"
      rel="noopener noreferrer"
    />
  );
};

/** The Admin Console, when the site has a route for its role and the user can view a team. */
export const AdminTab = ({ mobile }: StudioTabWidgetProps) => {
  // Nothing to link to, so nothing to ask Studio about.
  if (!resolveRouteByRole(adminConsoleRole)) {
    return null;
  }
  return (
    <AuthoringWidgetProviders>
      <AdminTabContent mobile={mobile} />
    </AuthoringWidgetProviders>
  );
};
