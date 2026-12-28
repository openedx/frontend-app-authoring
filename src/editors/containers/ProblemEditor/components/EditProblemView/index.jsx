import React, { useRef } from 'react';
import { useIntl, FormattedMessage } from '@edx/frontend-platform/i18n';

import {
  Container,
  Button,
  AlertModal,
  ActionRow,
  Toast,
} from '@openedx/paragon';

import PropTypes from 'prop-types';
import { useEditorContext } from '@src/editors/EditorContext';
import { useBlockTitle, useReturnUrl, useSaveBlock } from '@src/editors/data/apiHooks';
import analyticsEvt from '@src/editors/data/constants/analyticsEvt';
import { navigateCallback } from '@src/editors/hooks';
import AnswerWidget from './AnswerWidget';
import MarkdownToolbar from './MarkdownToolbar';
import SettingsWidget from './SettingsWidget';
import QuestionWidget from './QuestionWidget';
import EditorContainer from '../../../EditorContainer';
import editorContainerMessages from '@src/editors/containers/EditorContainer/messages';
import RawEditor from '../../../../sharedComponents/RawEditor';
import { ProblemTypeKeys } from '../../../../data/constants/problem';

import {
  checkIfEditorsDirty,
  parseState,
  saveWarningModalToggle,
  getContent,
} from './hooks';

import './index.scss';
import messages from './messages';
import ExplanationWidget from './ExplanationWidget';

import { ProblemEditorContextProvider } from './ProblemEditorContext';
import { useProblemState } from '../../ProblemStateContext';

const EditProblemView = ({ returnFunction }) => {
  const intl = useIntl();
  const editorRef = useRef(null);

  const {
    blockId,
    blockType,
    learningContextId,
  } = useEditorContext();
  const returnUrl = useReturnUrl();
  const title = useBlockTitle();
  const saveBlock = useSaveBlock();
  const { state: problemState, getState } = useProblemState();
  const { problemType, isMarkdownEditorEnabled } = problemState;

  const isAdvancedProblemType = problemType === ProblemTypeKeys.ADVANCED;

  const { isSaveWarningModalOpen, openSaveWarningModal, closeSaveWarningModal } = saveWarningModalToggle();

  const checkIfDirty = () => {
    if (isAdvancedProblemType && editorRef?.current) {
      return editorRef.current.observer?.lastChange !== 0;
    }
    return getState().isDirty || checkIfEditorsDirty();
  };

  // Called by the shell's Save button. Reads the latest state, not the one from this render.
  const getContentFromState = () => {
    const latest = getState();
    const latestIsAdvanced = latest.problemType === ProblemTypeKeys.ADVANCED;
    return getContent({
      problemState: latest,
      openSaveWarningModal,
      isAdvancedProblemType: latestIsAdvanced,
      isMarkdownEditorEnabled: latest.isMarkdownEditorEnabled,
      editorRef,
    });
  };

  // "Ok" in the warning modal saves anyway, skipping the checks that opened it.
  const saveAnyway = () => {
    // FIXME: this does not pass `isMarkdownEditorEnabled`, so from the markdown editor it saves the OLX built from
    // the visual state instead of the markdown. It never did (it passed `isMarkdown`, which `parseState` ignores);
    // kept as it was so as not to change behavior.
    const content = parseState({
      problem: getState(),
      isAdvanced: isAdvancedProblemType,
      ref: editorRef,
    })();
    saveBlock.mutate({ content, title }, {
      onSuccess: navigateCallback({
        returnFunction,
        destination: returnUrl,
        analyticsEvent: analyticsEvt.editorSaveClick,
        analytics: { blockId, blockType, learningContextId },
      }),
    });
  };

  return (
    <ProblemEditorContextProvider editorRef={editorRef}>
      <EditorContainer
        getContent={getContentFromState}
        isDirty={checkIfDirty}
        returnFunction={returnFunction}
      >
        {saveBlock.isError && (
          <Toast show onClose={() => saveBlock.reset()}>
            {intl.formatMessage(editorContainerMessages.contentSaveFailed)}
          </Toast>
        )}
        <AlertModal
          title={isAdvancedProblemType
            ? intl.formatMessage(messages.olxSettingDiscrepancyTitle)
            : intl.formatMessage(messages.noAnswerTitle)}
          isOpen={isSaveWarningModalOpen}
          onClose={closeSaveWarningModal}
          footerNode={
            <ActionRow>
              <Button variant="tertiary" onClick={closeSaveWarningModal}>
                <FormattedMessage {...messages.saveWarningModalCancelButtonLabel} />
              </Button>
              <Button onClick={saveAnyway}>
                <FormattedMessage {...messages.saveWarningModalSaveButtonLabel} />
              </Button>
            </ActionRow>
          }
        >
          {isAdvancedProblemType ? <FormattedMessage {...messages.olxSettingDiscrepancyBodyExplanation} /> : (
            <>
              <div>
                <FormattedMessage {...messages.saveWarningModalBodyQuestion} />
              </div>
              <div>
                <FormattedMessage {...messages.noAnswerBodyExplanation} />
              </div>
            </>
          )}
        </AlertModal>

        <div className="editProblemView d-flex flex-row flex-nowrap justify-content-end">
          {isAdvancedProblemType || isMarkdownEditorEnabled ?
            (
              <Container fluid className="advancedEditorTopMargin p-0">
                {isMarkdownEditorEnabled && <MarkdownToolbar editorRef={editorRef} />}
                <RawEditor
                  editorRef={editorRef}
                  lang={isMarkdownEditorEnabled ? 'markdown' : 'xml'}
                  content={isMarkdownEditorEnabled ? problemState.rawMarkdown : problemState.rawOLX}
                />
              </Container>
            ) :
            (
              <span className="flex-grow-1 mb-5">
                <QuestionWidget />
                <ExplanationWidget />
                <AnswerWidget problemType={problemType} />
              </span>
            )}

          <span className="editProblemView-settingsColumn">
            <SettingsWidget problemType={problemType} />
          </span>
        </div>
      </EditorContainer>
    </ProblemEditorContextProvider>
  );
};
EditProblemView.defaultProps = {
  returnFunction: null,
};

EditProblemView.propTypes = {
  returnFunction: PropTypes.func,
};

export default EditProblemView;
