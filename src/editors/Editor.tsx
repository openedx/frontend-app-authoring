// Note: there is no Editor.test.tsx. This component only works together with
// <EditorPage> as its parent, so they are tested together in EditorPage.test.tsx
import React from 'react';

import supportedEditors from './supportedEditors';
import type { EditorComponent } from './EditorComponent';
import AdvancedEditor from './AdvancedEditor';
import { PendingImagesProvider } from './sharedComponents/ImageUploadModal/PendingImagesContext';

export interface Props extends EditorComponent {
  blockType: string;
  blockId: string | null;
  learningContextId: string | null;
  lmsEndpointUrl: string | null;
  studioEndpointUrl: string | null;
}

const Editor: React.FC<Props> = ({
  blockType,
  blockId,
  onClose = null,
  returnFunction = null,
  extraProps,
}) => {
  const EditorComponent = supportedEditors[blockType];

  if (EditorComponent === undefined && blockId) {
    return (
      <AdvancedEditor
        usageKey={blockId}
        onClose={onClose}
      />
    );
  }

  return (
    <PendingImagesProvider>
      <EditorComponent {...{ onClose, returnFunction, extraProps }} />
    </PendingImagesProvider>
  );
};

export default Editor;
