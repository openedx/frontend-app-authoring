import React from 'react';
import { FormattedMessage, useIntl } from '@edx/frontend-platform/i18n';
import { getConfig } from '@edx/frontend-platform';

import { useEditorContext } from '@src/editors/EditorContext';
import { usePickableImages } from '@src/editors/sharedComponents/ImageUploadModal/usePickableImages';
import TinyMceWidget from '@src/editors/sharedComponents/TinyMceWidget';
import { useEditorRef, replaceStaticWithAsset } from '@src/editors/sharedComponents/TinyMceWidget/hooks';

import { useProblemState } from '../../../ProblemStateContext';
import messages from './messages';

const QuestionWidget = () => {
  const intl = useIntl();
  const { learningContextId, isLibrary, blockId } = useEditorContext();
  const images = usePickableImages();
  const { state: { question } } = useProblemState();
  const { editorRef, refReady, setEditorRef } = useEditorRef();
  const initialContent = question;
  const newContent = replaceStaticWithAsset({
    initialContent,
    learningContextId,
  });
  const questionContent = newContent || initialContent;
  let staticRootUrl;
  if (isLibrary) {
    staticRootUrl = `${getConfig().STUDIO_BASE_URL}/library_assets/blocks/${blockId}/`;
  }
  if (!refReady) { return null; }
  return (
    <div className="tinyMceWidget">
      <div className="h4 mb-3">
        <FormattedMessage {...messages.questionWidgetTitle} />
      </div>
      <TinyMceWidget
        id="question"
        editorType="question"
        editorRef={editorRef}
        editorContentHtml={questionContent}
        setEditorRef={setEditorRef}
        minHeight={150}
        placeholder={intl.formatMessage(messages.placeholder)}
        {...{
          images,
          isLibrary,
          learningContextId,
          staticRootUrl,
        }}
      />
    </div>
  );
};

export default QuestionWidget;
