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

  // The query the library pages make: shared with them.
  const { data: libraryData, isLoading } = useContentLibrary(libraryId);
  if (!isLoading && !libraryData) {
    // The page says the library could not be loaded.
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
      // The menus wait for the library too: whether there is a Settings menu depends on what the user may do in it.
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
