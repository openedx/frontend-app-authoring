import React from 'react';
import PropTypes from 'prop-types';

import {
  Spinner,
  Toast,
} from '@openedx/paragon';
import { useIntl } from '@edx/frontend-platform/i18n';

import { getConfig } from '@edx/frontend-platform';
import { useEditorContext } from '@src/editors/EditorContext';
import { useEditorBlock } from '@src/editors/data/apiHooks';

import EditorContainer from '../EditorContainer';
import RawEditor from '../../sharedComponents/RawEditor';
import * as hooks from './hooks';
import { usePickableImages } from '@src/editors/sharedComponents/ImageUploadModal/usePickableImages';
import messages from './messages';
import TinyMceWidget from '../../sharedComponents/TinyMceWidget';
import { useEditorRef, replaceStaticWithAsset } from '../../sharedComponents/TinyMceWidget/hooks';

const TextEditor = ({
  onClose,
  returnFunction,
}) => {
  const intl = useIntl();
  const {
    blockId,
    learningContextId,
    isLibrary,
    shouldCreateBlock,
  } = useEditorContext();
  const block = useEditorBlock();
  const images = usePickableImages();
  const { editorRef, refReady, setEditorRef } = useEditorRef();
  const showRawEditor = block.data?.metadata?.editor === 'raw';
  const blockFailed = block.isError;
  const blockFinished = shouldCreateBlock || block.isSuccess || block.isError;
  const initialContent = block.data?.data ?? '';
  const newContent = replaceStaticWithAsset({
    initialContent,
    learningContextId,
  });
  const editorContent = newContent || initialContent;
  let staticRootUrl;
  if (isLibrary) {
    staticRootUrl = `${getConfig().STUDIO_BASE_URL}/library_assets/blocks/${blockId}/`;
  }

  if (!refReady) { return null; }

  const selectEditor = () => {
    if (showRawEditor) {
      return (
        <RawEditor
          editorRef={editorRef}
          content={initialContent}
        />
      );
    }
    return (
      <TinyMceWidget
        editorType="text"
        editorRef={editorRef}
        editorContentHtml={editorContent}
        setEditorRef={setEditorRef}
        minHeight={500}
        maxHeight={500}
        initializeEditor={hooks.nullMethod}
        {...{
          images,
          isLibrary,
          learningContextId,
          staticRootUrl,
        }}
      />
    );
  };

  return (
    <EditorContainer
      getContent={hooks.getContent({ editorRef, showRawEditor })}
      isDirty={hooks.isDirty({ editorRef, showRawEditor })}
      onClose={onClose}
      returnFunction={returnFunction}
    >
      <div className="editor-body h-75 overflow-auto">
        <Toast show={blockFailed} onClose={hooks.nullMethod}>
          {intl.formatMessage(messages.couldNotLoadTextContext)}
        </Toast>

        {(!blockFinished)
          ? (
            <div className="text-center p-6">
              <Spinner
                animation="border"
                className="m-3"
                screenreadertext={intl.formatMessage(messages.spinnerScreenReaderText)}
              />
            </div>
          ) :
          (selectEditor())}
      </div>
    </EditorContainer>
  );
};
TextEditor.defaultProps = {
  returnFunction: null,
};
TextEditor.propTypes = {
  onClose: PropTypes.func.isRequired,
  returnFunction: PropTypes.func,
};

export default TextEditor;
