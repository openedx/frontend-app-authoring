import React from 'react';
import PropTypes from 'prop-types';

import {
  Spinner,
  Toast,
} from '@openedx/paragon';
import { useIntl, getSiteConfig } from '@openedx/frontend-base';
import { useEditorContext } from '@src/editors/EditorContext';
import { useEditorBlock } from '@src/editors/data/apiHooks';

import EditorContainer from '@src/editors/containers/EditorContainer';
import RawEditor from '@src/editors/sharedComponents/RawEditor';
import * as hooks from './hooks';
import { usePickableImages } from '@src/editors/sharedComponents/ImageUploadModal/usePickableImages';
import messages from './messages';
import TinyMceWidget from '@src/editors/sharedComponents/TinyMceWidget';
import { useEditorRef, replaceStaticWithAsset } from '@src/editors/sharedComponents/TinyMceWidget/hooks';

const TextEditor = ({
  onCancel,
  onSave,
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
    staticRootUrl = `${getSiteConfig().cmsBaseUrl}/library_assets/blocks/${blockId}/`;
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
      onCancel={onCancel}
      onSave={onSave}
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
TextEditor.propTypes = {
  onCancel: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
};

export default TextEditor;
