import { useIntl } from '@openedx/frontend-base';
import { useParams } from 'react-router-dom';

import AuthoringWidgetProviders from '@src/AuthoringWidgetProviders';
import { ContextBar, ContextBarIdentity } from '@src/generic/context-bar';
import { useContentLibrary } from '@src/library-authoring/data/apiHooks';
import { getAuthoringPath } from '@src/paths';

import messages from './messages';
import LibraryBarMenusSlot from './slots/LibraryBarMenusSlot';

// The menus the bar adds to its menus slot, loaded with it.
export { default as LibraryBarSettingsMenuSlot } from './slots/LibraryBarSettingsMenuSlot';
export { default as LibraryBarToolsMenuSlot } from './slots/LibraryBarToolsMenuSlot';

const LibraryBarContent = ({ libraryId }: { libraryId: string; }) => {
  const intl = useIntl();

  // The library pages make the same query, so this one shares their cache.
  const { data: libraryData, isLoading } = useContentLibrary(libraryId);
  if (!isLoading && !libraryData) {
    // The page itself shows that the library could not be loaded.
    return null;
  }

  return (
    <ContextBar
      context="library"
      label={intl.formatMessage(messages.label)}
      identity={libraryData ?
        (
          <ContextBarIdentity
            to={getAuthoringPath(`/library/${libraryId}`)}
            keyLine={`${libraryData.org} ${libraryData.slug}`}
            title={libraryData.title}
          />
        ) :
        null}
      // The menus also wait for the library, because the Settings menu depends on the user's permissions in it.
      menus={libraryData ? <LibraryBarMenusSlot libraryId={libraryId} /> : null}
    />
  );
};

/** The library bar: the library being edited, and its menus. On every library page. */
export const LibraryBar = () => {
  const { libraryId } = useParams();
  if (!libraryId) {
    return null;
  }
  return (
    <AuthoringWidgetProviders>
      <LibraryBarContent libraryId={libraryId} />
    </AuthoringWidgetProviders>
  );
};
