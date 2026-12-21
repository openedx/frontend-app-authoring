import React from 'react';
import { useIntl, FormattedMessage, getSiteConfig } from '@openedx/frontend-base';

import { useEditorContext } from '@src/editors/EditorContext';
import { usePickableImages } from '@src/editors/sharedComponents/ImageUploadModal/usePickableImages';
import TinyMceWidget from '@src/editors/sharedComponents/TinyMceWidget';
import { useEditorRef, replaceStaticWithAsset } from '@src/editors/sharedComponents/TinyMceWidget/hooks';

import { useProblemState } from '../../../ProblemStateContext';
import messages from './messages';

const ExplanationWidget = () => {
  const intl = useIntl();
  const { learningContextId, isLibrary, blockId } = useEditorContext();
  const images = usePickableImages();
  const { state: { settings } } = useProblemState();
  const { editorRef, refReady, setEditorRef } = useEditorRef();
  const initialContent = settings?.solutionExplanation || '';
  const newContent = replaceStaticWithAsset({
    initialContent,
    learningContextId,
  });
  const solutionContent = newContent || initialContent;
  let staticRootUrl;
  if (isLibrary) {
    staticRootUrl = `${getSiteConfig().cmsBaseUrl}/library_assets/blocks/${blockId}/`;
  }
  if (!refReady) { return null; }
  return (
    <div className="tinyMceWidget mt-4 text-primary-500">
      <div className="h4 mb-3">
        <FormattedMessage {...messages.solutionWidgetTitle} />
      </div>
      <div className="small mb-3">
        <FormattedMessage {...messages.solutionDescriptionText} />
      </div>
      <TinyMceWidget
        id="solution"
        editorType="solution"
        editorRef={editorRef}
        editorContentHtml={solutionContent}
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

export default ExplanationWidget;
