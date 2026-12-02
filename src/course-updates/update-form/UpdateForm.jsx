import React from 'react';
import PropTypes from 'prop-types';
import {
  ActionRow,
  Button,
  Form,
  Icon,
} from '@openedx/paragon';
import classNames from 'classnames';
import DatePicker from 'react-datepicker/dist';
import { useIntl } from '@edx/frontend-platform/i18n';
import { Calendar as CalendarIcon, Error as ErrorIcon } from '@openedx/paragon/icons';
import { Formik } from 'formik';

import {
  convertToStringFromDate,
  convertToDateFromString,
  isValidDate,
} from '../../utils';
import { DATE_FORMAT, DEFAULT_EMPTY_WYSIWYG_VALUE } from '../../constants';
import { WysiwygEditor } from '../../generic/WysiwygEditor';
import { REQUEST_TYPES } from '../constants';
import { geUpdateFormSettings } from './utils';
import messages from './messages';
import { DESCRIPTION_MAX_LENGTH, TITLE_MAX_LENGTH } from './openlmsHeadline';

const UpdateForm = ({
  close,
  requestType,
  onSubmit,
  courseUpdatesInitialValues,
  isInnerForm,
  isFirstUpdate,
}) => {
  const intl = useIntl();

  const {
    currentContent,
    formTitle,
    validationSchema,
    contentFieldName,
    submitButtonText,
  } = geUpdateFormSettings(requestType, courseUpdatesInitialValues, intl);

  return (
    <div className={classNames('update-form', {
      'update-form__inner': isInnerForm,
      'update-form__inner-first': isFirstUpdate,
    })}
    >
      <Formik
        initialValues={courseUpdatesInitialValues}
        validationSchema={validationSchema}
        validateOnMount
        validateOnBlur
        onSubmit={onSubmit}
      >
        {({
          values, errors, touched, handleSubmit, handleBlur, isValid, setFieldValue,
        }) => (
          <>
            <h3 className="update-form-title">{formTitle}</h3>
            {/* OpenLMS (PRD LMS 4.6): standard headline + summary for the learner Updates widget. */}
            {(requestType !== REQUEST_TYPES.edit_handouts) && (
              <>
                <Form.Group className="mb-3" isInvalid={Boolean(touched.title && errors.title)}>
                  <Form.Control
                    name="title"
                    floatingLabel={intl.formatMessage(messages.updateFormTitle)}
                    value={values.title ?? ''}
                    maxLength={TITLE_MAX_LENGTH}
                    onChange={(e) => setFieldValue('title', e.target.value)}
                    onBlur={handleBlur}
                    data-testid="course-updates-title"
                  />
                  {touched.title && errors.title ? (
                    <Form.Control.Feedback type="invalid">{errors.title}</Form.Control.Feedback>
                  ) : (
                    <Form.Control.Feedback>
                      {intl.formatMessage(messages.updateFormTitleHelp, { max: TITLE_MAX_LENGTH })}
                    </Form.Control.Feedback>
                  )}
                </Form.Group>
                <Form.Group className="mb-4" isInvalid={Boolean(touched.description && errors.description)}>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    name="description"
                    floatingLabel={intl.formatMessage(messages.updateFormDescription)}
                    value={values.description ?? ''}
                    maxLength={DESCRIPTION_MAX_LENGTH}
                    onChange={(e) => setFieldValue('description', e.target.value)}
                    onBlur={handleBlur}
                    data-testid="course-updates-description"
                  />
                  {touched.description && errors.description ? (
                    <Form.Control.Feedback type="invalid">{errors.description}</Form.Control.Feedback>
                  ) : (
                    <Form.Control.Feedback>
                      {intl.formatMessage(messages.updateFormDescriptionHelp, { max: DESCRIPTION_MAX_LENGTH })}
                    </Form.Control.Feedback>
                  )}
                </Form.Group>
              </>
            )}
            {(requestType !== REQUEST_TYPES.edit_handouts) && (
              <Form.Group className="mb-4 datepicker-field datepicker-custom">
                <Form.Control.Feedback className="datepicker-float-labels">
                  {intl.formatMessage(messages.updateFormDate)}
                </Form.Control.Feedback>
                <div className="position-relative">
                  <Icon
                    src={CalendarIcon}
                    className="datepicker-custom-control-icon"
                    alt={intl.formatMessage(messages.updateFormCalendarAltText)}
                  />
                  <DatePicker
                    name="date"
                    data-testid="course-updates-datepicker"
                    selected={isValidDate(values.date) ? convertToDateFromString(values.date) : ''}
                    dateFormat={DATE_FORMAT}
                    className={classNames('datepicker-custom-control', {
                      'datepicker-custom-control_isInvalid': Boolean(errors.date),
                    })}
                    autoComplete="off"
                    selectsStart
                    showPopperArrow={false}
                    onChange={(value) => {
                      if (!isValidDate(value)) {
                        return;
                      }
                      setFieldValue('date', convertToStringFromDate(value));
                    }}
                  />
                </div>
                {/* Only a date problem shows the date error (not, e.g., an empty title). */}
                {Boolean(errors.date) && (
                  <div className="datepicker-field-error">
                    <Icon src={ErrorIcon} className="text-danger-500" alt={intl.formatMessage(messages.updateFormErrorAltText)} />
                    <span className="message-error">{intl.formatMessage(messages.updateFormInValid)}</span>
                  </div>
                )}
              </Form.Group>
            )}
            <Form.Group className="m-0 mb-3">
              <WysiwygEditor
                initialValue={currentContent}
                data-testid="course-updates-wisiwyg-editor"
                name={contentFieldName}
                minHeight={300}
                onChange={(value) => {
                  setFieldValue(contentFieldName, value || DEFAULT_EMPTY_WYSIWYG_VALUE);
                }}
              />
            </Form.Group>
            <ActionRow>
              <Button variant="tertiary" type="button" onClick={close}>
                {intl.formatMessage(messages.cancelButton)}
              </Button>
              <Button onClick={handleSubmit} type="submit" disabled={!isValid}>
                {submitButtonText}
              </Button>
            </ActionRow>
          </>
        )}
      </Formik>
    </div>
  );
};

UpdateForm.defaultProps = {
  isInnerForm: false,
  isFirstUpdate: false,
};

UpdateForm.propTypes = {
  // eslint-disable-next-line react/forbid-prop-types
  courseUpdatesInitialValues: PropTypes.object.isRequired,
  close: PropTypes.func.isRequired,
  requestType: PropTypes.string.isRequired,
  onSubmit: PropTypes.func.isRequired,
  isInnerForm: PropTypes.bool,
  isFirstUpdate: PropTypes.bool,
};

export default UpdateForm;
