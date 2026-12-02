import * as Yup from 'yup';

import { REQUEST_TYPES } from '../constants';
import messages from './messages';
import { DESCRIPTION_MAX_LENGTH, TITLE_MAX_LENGTH } from './openlmsHeadline';

/**
 * Get Update form settings depending on requestType
 * @param {typeof REQUEST_TYPES} requestType - one of REQUEST_TYPES
 * @param {object} courseUpdatesInitialValues - form initial values depending on requestType
 * @returns {{
  *  currentContent: string,
  *  validationSchema: object,
  *  formTitle: string,
  *  submitButtonText: string,
  *  contentFieldName: string
 *  }}
 */
const geUpdateFormSettings = (requestType, courseUpdatesInitialValues, intl) => {
  const tooLong = (max) => intl.formatMessage(messages.updateFormTooLong, { max });
  const required = intl.formatMessage(messages.updateFormRequired);
  // OpenLMS (PRD LMS 4.6): new updates need a headline and summary for the learner widget.
  // Editing an older update keeps them optional so it can still be saved without one.
  const headlineSchema = (isRequired) => ({
    title: isRequired
      ? Yup.string().trim().required(required).max(TITLE_MAX_LENGTH, tooLong(TITLE_MAX_LENGTH))
      : Yup.string().trim().max(TITLE_MAX_LENGTH, tooLong(TITLE_MAX_LENGTH)),
    description: isRequired
      ? Yup.string().trim().required(required).max(DESCRIPTION_MAX_LENGTH, tooLong(DESCRIPTION_MAX_LENGTH))
      : Yup.string().trim().max(DESCRIPTION_MAX_LENGTH, tooLong(DESCRIPTION_MAX_LENGTH)),
  });
  const updatesValidationSchema = (isNew) => Yup.object().shape({
    id: Yup.number().required(),
    date: Yup.date().required(),
    content: Yup.string(),
    ...headlineSchema(isNew),
  });

  switch (requestType) {
    case REQUEST_TYPES.edit_handouts:
      return {
        currentContent: courseUpdatesInitialValues.data,
        formTitle: intl.formatMessage(messages.editHandoutsTitle),
        validationSchema: Yup.object().shape(),
        contentFieldName: 'data',
        submitButtonText: intl.formatMessage(messages.saveButton),
      };
    case REQUEST_TYPES.add_new_update:
      return {
        currentContent: courseUpdatesInitialValues.content,
        formTitle: intl.formatMessage(messages.addNewUpdateTitle),
        validationSchema: updatesValidationSchema(true),
        contentFieldName: 'content',
        submitButtonText: intl.formatMessage(messages.postButton),
      };
    case REQUEST_TYPES.edit_update:
      return {
        currentContent: courseUpdatesInitialValues.content,
        formTitle: intl.formatMessage(messages.editUpdateTitle),
        validationSchema: updatesValidationSchema(false),
        contentFieldName: 'content',
        submitButtonText: intl.formatMessage(messages.postButton),
      };
    default:
      return '';
  }
};

export { geUpdateFormSettings };
