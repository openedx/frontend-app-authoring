import React from 'react';
import { EditorComponent } from '@src/editors/EditorComponent';
import { useEditorContext } from '@src/editors/EditorContext';
import PdfEditorContainer from './components/PdfEditorContainer';
import { PdfBlockContextProvider } from './contexts';

/**
 * Renders the form with all fields to embed a PDF.
 */
const PdfEditor: React.FC<EditorComponent> = (props) => {
  const { blockId } = useEditorContext();

  return (
    <PdfBlockContextProvider blockId={blockId}>
      <PdfEditorContainer {...props} />
    </PdfBlockContextProvider>
  );
};

export default PdfEditor;
