import { resolveRouteByRole, useIntl } from '@openedx/frontend-base';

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
import StudioTab from './StudioTab';
import messages from './messages';

/** The Admin Console's route role: another app's, so written here. */
const adminConsoleRole = 'org.openedx.frontend.role.adminConsole';

/** Where a tab is rendered: the desktop header's primary links, or the mobile menu. */
export interface StudioTabWidgetProps {
  mobile?: boolean;
}

/** The tab's `id`: `studio-tab-<name>` on desktop, `studio-mobile-tab-<name>` in the mobile menu. */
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
      <StudioTab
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
  // The query Studio home and the library pages make: shared with them, and cached.
  const { data: studioHomeData } = useStudioHomeData();
  // Shown when Studio home showed its Libraries tab.
  if (!studioHomeData?.librariesV2Enabled) {
    return null;
  }
  return (
    <StudioTab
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
  // Shown when Studio home showed its Taxonomies tab.
  if (!getAuthoringConfig().ENABLE_TAGGING_TAXONOMY_PAGES) {
    return null;
  }
  return (
    <AuthoringWidgetProviders>
      <StudioTab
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
  // Shown to the users Studio home showed its "Roles and permissions" button to: with the authz waffle flag on, those
  // who can view a team somewhere, on any course or any library. The same queries Studio home makes.
  const { enableAuthzCourseAuthoring } = useWaffleFlags();
  const { data: viewTeamPermissions } = useUserPermissions(getViewTeamPermissions(), enableAuthzCourseAuthoring);
  if (!viewTeamPermissions?.canViewCourseTeam && !viewTeamPermissions?.canViewLibraryTeam) {
    return null;
  }
  // In a new tab, as Studio home's button did: the Admin Console does not show the Studio chrome yet, so following the
  // link in place would leave the user with no way back.
  return (
    <StudioTab
      id={tabId('admin', mobile)}
      label={intl.formatMessage(messages.adminTab)}
      role={adminConsoleRole}
      sectionRoles={[adminConsoleRole]}
      newTab
    />
  );
};

/** The Admin Console, where the site resolves its role and the user can view a team. */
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
