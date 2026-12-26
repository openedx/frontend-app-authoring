import React, { useRef } from 'react';
import { useIntl, FormattedMessage } from '@edx/frontend-platform/i18n';

import {
  Container,
  Button,
  AlertModal,
  ActionRow,
} from '@openedx/paragon';

import PropTypes from 'prop-types';
import AnswerWidget from './AnswerWidget';
import SettingsWidget from './SettingsWidget';
import QuestionWidget from './QuestionWidget';
import EditorContainer from '../../../EditorContainer';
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
  const saveRef = useRef(null);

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

  // "Ok" in the warning modal saves anyway, skipping the checks that opened it. It goes through the shell's own save,
  // so that a new block is created first, and a retry reuses that block.
  const saveAnyway = () => {
    // FIXME: this does not pass `isMarkdownEditorEnabled`, so from the markdown editor it saves the OLX built from
    // the visual state instead of the markdown. It never did (it passed `isMarkdown`, which `parseState` ignores);
    // kept as it was so as not to change behavior.
    saveRef.current(parseState({
      problem: getState(),
      isAdvanced: isAdvancedProblemType,
      ref: editorRef,
    }));
    // Every call that succeeds returns to the unit, so do not leave "Ok" there to be clicked twice.
    closeSaveWarningModal();
  };

  return (
    <ProblemEditorContextProvider editorRef={editorRef}>
      <EditorContainer
        getContent={getContentFromState}
        isDirty={checkIfDirty}
        returnFunction={returnFunction}
        saveRef={saveRef}
      >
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
EditProblemView.defaultProps = {
  returnFunction: null,
};

EditProblemView.propTypes = {
  returnFunction: PropTypes.func,
};

export default EditProblemView;
