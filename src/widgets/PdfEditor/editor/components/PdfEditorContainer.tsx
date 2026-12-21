import React, { useContext } from 'react';
import { PdfBlockContext } from '../contexts';
import { Formik } from 'formik';
import { EditorComponent } from '@src/editors/EditorComponent';
import PdfEditingModal from './PdfEditingModal';

const PdfEditorContainer: React.FC<EditorComponent> = (props) => {
  const { fields } = useContext(PdfBlockContext);
  return (
    <Formik initialValues={fields} onSubmit={() => undefined}>
      <PdfEditingModal {...props} />
    </Formik>
  );
};

export default PdfEditorContainer;
