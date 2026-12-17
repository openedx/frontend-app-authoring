import { providesChromelessRolesId } from '@openedx/frontend-base';

import { authoringEditorRole, authoringEmbedRole } from './constants';

const provides = {
  // The full-page editors and the pages legacy Studio loads in iframes render without the site's header and footer.
  [providesChromelessRolesId]: [authoringEditorRole, authoringEmbedRole],
};

export default provides;
