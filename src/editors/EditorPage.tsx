import React from 'react';

import Editor from './Editor';
import ErrorBoundary from './sharedComponents/ErrorBoundary';
import { EditorComponent } from './EditorComponent';
import { EditorContextProvider } from './EditorContext';

interface Props extends EditorComponent {
  blockId?: string;
  blockType: string;
  courseId: string;
  lmsEndpointUrl?: string;
  studioEndpointUrl?: string;
  children?: never;
}

/**
 * Wraps the editors with the editor context and an error boundary.
 */
const EditorPage: React.FC<Props> = ({
  courseId,
  blockType,
  blockId = null,
  lmsEndpointUrl = null,
  studioEndpointUrl = null,
  onClose = null,
  returnFunction = null,
  extraProps = null,
}) => (
  <EditorContextProvider
    learningContextId={courseId}
    blockId={blockId}
    blockType={blockType}
    studioEndpointUrl={studioEndpointUrl}
    lmsEndpointUrl={lmsEndpointUrl}
  >
    <ErrorBoundary
      {...{
        learningContextId: courseId,
        studioEndpointUrl,
      }}
    >
      <Editor
        {...{
          onClose,
          learningContextId: courseId,
          blockType,
          blockId,
          lmsEndpointUrl,
          studioEndpointUrl,
          returnFunction,
          extraProps,
        }}
      />
    </ErrorBoundary>
  </EditorContextProvider>
);

export default EditorPage;
