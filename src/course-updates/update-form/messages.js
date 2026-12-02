import { defineMessages } from '@edx/frontend-platform/i18n';

const messages = defineMessages({
  updateFormDate: {
    id: 'course-authoring.course-updates.update-form.date',
    defaultMessage: 'Date',
  },
  updateFormTitle: {
    id: 'course-authoring.course-updates.update-form.title',
    defaultMessage: 'Title',
    description: 'OpenLMS: label for the course update headline shown in the learner dashboard widget',
  },
  updateFormTitleHelp: {
    id: 'course-authoring.course-updates.update-form.title-help',
    defaultMessage: 'Headline learners see in their Updates widget (up to {max} characters).',
    description: 'OpenLMS: help text for the course update title field',
  },
  updateFormDescription: {
    id: 'course-authoring.course-updates.update-form.description',
    defaultMessage: 'Description',
    description: 'OpenLMS: label for the course update short summary',
  },
  updateFormDescriptionHelp: {
    id: 'course-authoring.course-updates.update-form.description-help',
    defaultMessage: 'Short summary shown under the headline (up to {max} characters).',
    description: 'OpenLMS: help text for the course update description field',
  },
  updateFormRequired: {
    id: 'course-authoring.course-updates.update-form.required',
    defaultMessage: 'Required.',
    description: 'OpenLMS: validation message for an empty required field',
  },
  updateFormTooLong: {
    id: 'course-authoring.course-updates.update-form.too-long',
    defaultMessage: 'Must be {max} characters or fewer.',
    description: 'OpenLMS: validation message for a field over its length limit',
  },
  updateFormInValid: {
    id: 'course-authoring.course-updates.update-form.inValid',
    defaultMessage: 'Action required: Enter a valid date.',
  },
  updateFormCalendarAltText: {
    id: 'course-authoring.course-updates.update-form.calendar-alt-text',
    defaultMessage: 'Calendar for datepicker input',
  },
  updateFormErrorAltText: {
    id: 'course-authoring.course-updates.update-form.error-alt-text',
    defaultMessage: 'Error icon',
  },
  addNewUpdateTitle: {
    id: 'course-authoring.course-updates.update-form.new-update-title',
    defaultMessage: 'Add new update',
  },
  editUpdateTitle: {
    id: 'course-authoring.course-updates.update-form.edit-update-title',
    defaultMessage: 'Edit update',
  },
  editHandoutsTitle: {
    id: 'course-authoring.course-updates.update-form.edit-handouts-title',
    defaultMessage: 'Edit handouts',
  },
  saveButton: {
    id: 'course-authoring.course-updates.actions.save',
    defaultMessage: 'Save',
  },
  postButton: {
    id: 'course-authoring.course-updates.actions.post',
    defaultMessage: 'Post',
  },
  cancelButton: {
    id: 'course-authoring.course-updates.actions.cancel',
    defaultMessage: 'Cancel',
  },
});

export default messages;
