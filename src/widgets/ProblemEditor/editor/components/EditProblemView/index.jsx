import React, { useRef } from 'react';
import { useIntl, FormattedMessage } from '@openedx/frontend-base';

import {
  Container,
  Button,
  AlertModal,
  ActionRow,
  Toast,
} from '@openedx/paragon';

import PropTypes from 'prop-types';
import { useBlockTitle, useSaveBlock } from '@src/editors/data/apiHooks';
import { useSendSaveEvent } from '@src/editors/containers/EditorContainer/hooks';
import AnswerWidget from './AnswerWidget';
import SettingsWidget from './SettingsWidget';
import QuestionWidget from './QuestionWidget';
import EditorContainer from '@src/editors/containers/EditorContainer';
import RawEditor from '@src/editors/sharedComponents/RawEditor';
import { ProblemTypeKeys } from '@src/editors/data/constants/problem';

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

const EditProblemView = ({ onCancel, onSave }) => {
  const intl = useIntl();
  const editorRef = useRef(null);

  const sendSaveEvent = useSendSaveEvent();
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
      onSuccess: (response) => {
        sendSaveEvent();
        onSave(response);
      },
    });
  };

  return (
    <ProblemEditorContextProvider editorRef={editorRef}>
      <EditorContainer
        getContent={getContentFromState}
        isDirty={checkIfDirty}
        onCancel={onCancel}
        onSave={onSave}
      >
        {saveBlock.isError && (
          <Toast show onClose={() => saveBlock.reset()}>
            {intl.formatMessage(messages.contentSaveFailed)}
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
EditProblemView.propTypes = {
  onCancel: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
};

export default EditProblemView;
