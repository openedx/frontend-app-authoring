import { defineMessages } from '@edx/frontend-platform/i18n';

const messages = defineMessages({
  formatting: {
    id: 'authoring.problemEditor.markdown.formatting',
    defaultMessage: 'Problem formatting',
    description: 'Accessible name of the toolbar in the Markdown problem editor',
  },
  heading: {
    id: 'authoring.problemEditor.markdown.heading',
    defaultMessage: 'Heading',
    description: 'Format selected text as a problem heading',
  },
  multipleChoice: {
    id: 'authoring.problemEditor.markdown.multipleChoice',
    defaultMessage: 'Multiple choice',
    description: 'Insert a single-select answer list',
  },
  checkboxes: {
    id: 'authoring.problemEditor.markdown.checkboxes',
    defaultMessage: 'Checkboxes',
    description: 'Insert a multi-select answer list',
  },
  textInput: {
    id: 'authoring.problemEditor.markdown.textInput',
    defaultMessage: 'Text input',
    description: 'Insert a text answer',
  },
  numericalInput: {
    id: 'authoring.problemEditor.markdown.numericalInput',
    defaultMessage: 'Numerical input',
    description: 'Insert a numerical answer',
  },
  dropdown: {
    id: 'authoring.problemEditor.markdown.dropdown',
    defaultMessage: 'Dropdown',
    description: 'Insert a dropdown list of answers',
  },
  explanation: {
    id: 'authoring.problemEditor.markdown.explanation',
    defaultMessage: 'Explanation',
    description: 'Format selected text as a solution',
  },
  sampleExplanation: {
    id: 'authoring.problemEditor.markdown.sampleExplanation',
    defaultMessage: 'Short explanation',
    description: 'Placeholder text inserted into a new solution in the Markdown problem editor',
  },
  saveWarningModalCancelButtonLabel: {
    id: 'authoring.problemEditor.editProblemView.saveWarningModal.cancelButton.label',
    defaultMessage: 'Cancel',
    description: 'Label for cancel button in the save warning modal',
  },
  saveWarningModalSaveButtonLabel: {
    id: 'authoring.problemEditor.editProblemView.saveWarningModal.saveButton.label',
    defaultMessage: 'Ok',
    description: 'Label for save button in the save warning modal',
  },
  saveWarningModalBodyQuestion: {
    id: 'authoring.problemEditor.editProblemView.saveWarningModal.body.question',
    defaultMessage: 'Are you sure you want to exit the editor?',
    description: 'Question in body of save warning modal',
  },
  noAnswerTitle: {
    id: 'authoring.problemEditor.editProblemView.saveWarningModal.noAnswer.title',
    defaultMessage: 'No answer specified',
    description: 'Title for no answer modal',
  },
  noAnswerBodyExplanation: {
    id: 'authoring.problemEditor.editProblemView.saveWarningModal.noAnswer.body.explanation',
    defaultMessage: 'No correct answer has been specified.',
    description: 'Explanation in body of no answer modal',
  },
  olxSettingDiscrepancyTitle: {
    id: 'authoring.problemEditor.editProblemView.saveWarningModal.olxSettingDiscrepancy.title',
    defaultMessage: 'OLX settings discrepancy',
    description: 'Title for mismatched settings modal',
  },
  olxSettingDiscrepancyBodyExplanation: {
    id: 'authoring.problemEditor.editProblemView.saveWarningModal.olxSettingDiscrepancy.body.explanation',
    defaultMessage: `A discrepancy was found between the settings defined in the OLX's problem tag and the
      settings selected in the sidebar. The settings defined in the OLX's problem tag will be saved and
      corresponding values in the sidebar will be discarded.`,
    description: 'Explanation in body of mismatched settings modal',
  },
});

export default messages;
