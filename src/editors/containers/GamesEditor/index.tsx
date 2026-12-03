import React from 'react';

import type { EditorComponent } from '@src/editors/EditorComponent';
import { useEditorContext } from '@src/editors/EditorContext';
import { GamesEditorForBlock } from './GamesEditor';

/**
 * Built-in editor for the `games` XBlock (edx-games).
 *
 * As PdfEditor does, it takes the block's identity from the editor context,
 * and keeps everything else (settings, cards, uploads, errors) in its own
 * React Query and store state.
 */
const GamesEditor: React.FC<EditorComponent> = ({ onClose = null, returnFunction = null }) => {
  // The context falls back to the configured Studio when the page gives no endpoint.
  const { blockId, studioEndpointUrl } = useEditorContext();

  // One editor instance per block and per Studio. Keying remounts everything
  // when the page moves to another block without unmounting, so the previous
  // block's cards, pending uploads and waiting saves cannot leak into the new
  // one (its cards would otherwise stay "loaded", and saveable, until the new
  // fetch resolved). The same id on a different Studio is different content.
  return (
    <GamesEditorForBlock
      key={`${blockId}|${studioEndpointUrl}`}
      blockId={blockId}
      studioEndpointUrl={studioEndpointUrl}
      onClose={onClose}
      returnFunction={returnFunction}
    />
  );
};

export default GamesEditor;
