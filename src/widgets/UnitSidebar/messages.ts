import { defineMessages } from '@openedx/frontend-base';

// The pages' names are in `pageMessages.ts`.
const messages = defineMessages({
  sidebarAddNewTab: {
    id: 'course-authoring.unit-page.sidebar.add.tab.add-new',
    defaultMessage: 'Add New',
    description: 'Label of tab in the sidebar for add new content.',
  },
  sidebarAddExistingTab: {
    id: 'course-authoring.unit-page.sidebar.add.tab.add-existing',
    defaultMessage: 'Add Existing',
    description: 'Label of tab in the sidebar for add existing content.',
  },
  sidebarAddTextButton: {
    id: 'course-authoring.unit-page.sidebar.add.new.text',
    defaultMessage: 'Text',
    description: 'Label for the button to create a new Text block',
  },
  sidebarAddProblemButton: {
    id: 'course-authoring.unit-page.sidebar.add.new.problem',
    defaultMessage: 'Problem',
    description: 'Label for the button to create a new Problem block',
  },
  sidebarAddVideoButton: {
    id: 'course-authoring.unit-page.sidebar.add.new.video',
    defaultMessage: 'Video',
    description: 'Label for the button to create a new Video block',
  },
  sidebarAddOpenResponseButton: {
    id: 'course-authoring.unit-page.sidebar.add.new.open-response',
    defaultMessage: 'Open Response',
    description: 'Label for the button to create a new Open Response block',
  },
  sidebarAddProblemBankButton: {
    id: 'course-authoring.unit-page.sidebar.add.new.problem-bank',
    defaultMessage: 'Problem Bank',
    description: 'Label for the button to create a new Problem Bank block',
  },
  sidebarAddDragDropButton: {
    id: 'course-authoring.unit-page.sidebar.add.new.drag-and-drop',
    defaultMessage: 'Drag Drop',
    description: 'Label for the button to create a new Drag and Drop block',
  },
  sidebarAddAdvancedButton: {
    id: 'course-authoring.unit-page.sidebar.add.new.advanced',
    defaultMessage: 'Advanced',
    description: 'Label for the button to open the Advanced blocks list',
  },
  videoPickerModalTitle: {
    id: 'course-authoring.course-unit.sidebar.modal.video-title.text',
    defaultMessage: 'Select video',
    description: 'Video picker modal title.',
  },
  sidebarAddBackButton: {
    id: 'course-authoring.course-unit.sidebar.add.back.button',
    defaultMessage: 'Back',
    description: 'Label for the button to go back from the add advanced block page',
  },
  sidebarAddAdvancedBlocksTitle: {
    id: 'course-authoring.course-unit.sidebar.add.back.button',
    defaultMessage: 'Advanced Blocks',
    description: 'Title for the add advanced blocks page in the unit sidebar',
  },
  // Copies of the problem editor's problem type names, with the same IDs.
  'problemType.multiplechoiceresponse.title': {
    id: 'authoring.problemeditor.problemtype.singleselect.title',
    defaultMessage: 'Single select',
    description: 'Title for single select problem type',
  },
  'problemType.choiceresponse.title': {
    id: 'authoring.problemeditor.problemtype.multiselect.title',
    defaultMessage: 'Multi-select',
    description: 'Title for multi-select problem type',
  },
  'problemType.optionresponse.title': {
    id: 'authoring.problemeditor.problemtype.dropdown.title',
    defaultMessage: 'Dropdown',
    description: 'Title for dropdown problem type',
  },
  'problemType.numericalresponse.title': {
    id: 'authoring.problemeditor.problemtype.numeric.title',
    defaultMessage: 'Numerical input',
    description: 'Title for numerical input problem type',
  },
  'problemType.stringresponse.title': {
    id: 'authoring.problemeditor.problemtype.textinput.title',
    defaultMessage: 'Text input',
    description: 'Title for text input problem type',
  },
  'problemType.advanced.title': {
    id: 'authoring.problemeditor.problemtype.advanced.title',
    defaultMessage: 'Advanced Problem',
    description: 'Title for advanced problem type',
  },
});

export default messages;
