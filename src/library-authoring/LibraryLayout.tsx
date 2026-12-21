import React from 'react';
import { Outlet, useParams } from 'react-router-dom';

import { LibraryProvider } from './common/context/LibraryContext';
import { SidebarProvider } from './common/context/SidebarContext';
import { ComponentPicker } from './component-picker';
import { ComponentEditorModal } from './components/ComponentEditorModal';
import { CreateCollectionModal } from './create-collection';
import { CreateContainerModal } from './create-container';
import { LibraryTeamModal } from './library-team';

/**
 * The layout route of `library/:libraryId`. It wraps every library page in the library's context and global modals.
 * The pages are its child routes, in `src/routes.tsx`.
 */
const LibraryLayout: React.FC<React.PropsWithChildren> = ({ children }) => {
  const {
    libraryId,
    collectionId,
    containerId,
  } = useParams();

  if (libraryId === undefined) {
    // istanbul ignore next - This shouldn't be possible; it's just here to satisfy the type checker.
    throw new Error('Error: route is missing libraryId.');
  }

  return (
    <LibraryProvider
      /** NOTE: We need to pass the collectionId or containerId as key to the LibraryProvider to force a re-render
       * when we navigate to a collection or container page. This is necessary to make the back/forward navigation
       * work correctly, as the LibraryProvider needs to rebuild the state from the URL.
       */
      key={collectionId || containerId}
      libraryId={libraryId}
      /** NOTE: The component picker modal to use. We need to pass it as a reference instead of
       * directly importing it to avoid the import cycle:
       * LibraryAndComponentPicker > LibraryAuthoringPage/LibraryCollectionPage >
       * Sidebar > AddContent > LibraryAndComponentPicker */
      componentPicker={ComponentPicker}
    >
      <SidebarProvider>
        {children ?? <Outlet />}
        <CreateCollectionModal />
        <CreateContainerModal />
        <ComponentEditorModal />
        <LibraryTeamModal />
      </SidebarProvider>
    </LibraryProvider>
  );
};

export default LibraryLayout;
