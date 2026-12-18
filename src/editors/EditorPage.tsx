import React from 'react';

import Editor from './Editor';
import ErrorBoundary from './sharedComponents/ErrorBoundary';
import { EditorComponent } from './EditorComponent';
import { EditorContextProvider } from './EditorContext';

interface Props extends EditorComponent {
  /** A usage key, or an empty string to create a new block of `blockType`. */
  blockId: string;
  blockType: string;
  courseId: string;
  children?: never;
}

/**
 * Wraps the editors with the editor context and an error boundary.
 */
const EditorPage: React.FC<Props> = ({
  courseId,
  blockType,
  blockId,
  onClose = null,
  returnFunction = null,
  extraProps = null,
}) => (
  <EditorContextProvider
    learningContextId={courseId}
    blockId={blockId}
    blockType={blockType}
  >
    <ErrorBoundary learningContextId={courseId}>
      <Editor
        {...{
          onClose,
          blockType,
          blockId,
          returnFunction,
          extraProps,
        }}
      />
    </ErrorBoundary>
  </EditorContextProvider>
);

export default EditorPage;
