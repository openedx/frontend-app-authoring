import { useEffect, useState } from 'react';
import { useIntl } from '@openedx/frontend-base';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { useNavigate } from 'react-router-dom';

import { REGEX_RULES } from '@src/constants';
import { getAuthoringPath } from '@src/paths';
import { MAX_TOTAL_LENGTH, TOTAL_LENGTH_KEY } from '@src/data/constants';
import { useStudioHomeData } from '@src/studio-home/data/apiHooks';
import {
  useCreateOrRerunCourse as useCreateOrRerunCourseMutation,
  useOrganizationListData,
} from '@src/generic/data/apiHooks';
import messages from './messages';

const useCreateOrRerunCourse = (initialValues) => {
  const intl = useIntl();
  const navigate = useNavigate();
  const createOrRerunCourse = useCreateOrRerunCourseMutation();
  // Errors the server reports in a successful response, such as "this course already exists".
  const [postErrors, setPostErrors] = useState({});
  const { data: studioHomeData } = useStudioHomeData();
  const {
    canCreateOrganizations,
    allowedOrganizations,
    allowToCreateNewOrg,
  } = studioHomeData || {};
  const { data: allOrganizations } = useOrganizationListData(!!canCreateOrganizations);
  const [isFormFilled, setFormFilled] = useState(false);
  const [showErrorBanner, setShowErrorBanner] = useState(false);
  // Empty until loaded: the organization field can be typed in before then.
  const organizations = (canCreateOrganizations ? allOrganizations : allowedOrganizations) ?? [];

  const { specialCharsRule, noSpaceRule } = REGEX_RULES;
  const totalLengthError = intl.formatMessage(messages.totalLengthError, { maxLength: MAX_TOTAL_LENGTH });
  const validationSchema = Yup.object().shape({
    displayName: Yup.string().required(
      intl.formatMessage(messages.requiredFieldError),
    ),
    org: Yup.string()
      .required(intl.formatMessage(messages.requiredFieldError))
      .matches(
        specialCharsRule,
        intl.formatMessage(messages.disallowedCharsError),
      )
      .matches(noSpaceRule, intl.formatMessage(messages.noSpaceError)),
    number: Yup.string()
      .required(intl.formatMessage(messages.requiredFieldError))
      .matches(
        specialCharsRule,
        intl.formatMessage(messages.disallowedCharsError),
      )
      .matches(noSpaceRule, intl.formatMessage(messages.noSpaceError)),
    run: Yup.string()
      .required(intl.formatMessage(messages.requiredFieldError))
      .matches(
        specialCharsRule,
        intl.formatMessage(messages.disallowedCharsError),
      )
      .matches(noSpaceRule, intl.formatMessage(messages.noSpaceError)),
  }).test(TOTAL_LENGTH_KEY, totalLengthError, function validateTotalLength() {
    const { org, number, run } = this?.options.originalValue || {};
    if ((org?.length || 0) + (number?.length || 0) + (run?.length || 0) > MAX_TOTAL_LENGTH) {
      return this.createError({ path: TOTAL_LENGTH_KEY, message: totalLengthError });
    }
    return true;
  });

  const {
    values,
    errors,
    touched,
    handleChange,
    handleBlur,
    setFieldValue,
  } = useFormik({
    initialValues,
    enableReinitialize: true,
    validateOnBlur: false,
    validationSchema,
  });

  useEffect(() => {
    setFormFilled(
      Object.entries(values)
        ?.filter(([key]) => key !== 'undefined')
        .every(([, value]) => value),
    );
    setPostErrors({});
  }, [values]);

  useEffect(() => {
    setShowErrorBanner(!!postErrors.errMsg);
  }, [postErrors]);

  /**
   * Send the form. A rerun (`isRerun`) always goes back to Studio Home, where
   * the rerun shows as in progress. A new course opens its outline.
   */
  const submitCourse = (courseData, isRerun) => {
    createOrRerunCourse.mutate(courseData, {
      onSuccess: (response) => {
        setPostErrors('errMsg' in response ? response : {});
        let redirectUrlObj = {};
        if (isRerun) {
          redirectUrlObj = { url: '/home' };
        } else if ('url' in response) {
          redirectUrlObj = response;
        }
        const { url, destinationCourseKey } = redirectUrlObj;
        // New courses' url to the outline page is provided in the url. However, for course
        // re-runs the url is /course/. The actual destination for the rer-run's  outline
        // is in the destionationCourseKey attribute from the api.
        // Either way, it is a path relative to Authoring's root.
        if (url) {
          if (destinationCourseKey) {
            navigate(getAuthoringPath(`${url}${destinationCourseKey}`));
          } else {
            navigate(getAuthoringPath(url));
          }
        }
      },
    });
  };

  const clearPostErrors = () => setPostErrors({});

  const hasErrorField = (fieldName) => !!errors[fieldName] && !!touched[fieldName];
  const isFormInvalid = Object.keys(errors).length;

  return {
    intl,
    errors,
    values,
    postErrors,
    isFormFilled,
    isFormInvalid,
    isSaving: createOrRerunCourse.isPending,
    organizations,
    allowToCreateNewOrg,
    showErrorBanner,
    submitCourse,
    clearPostErrors,
    handleBlur,
    handleChange,
    hasErrorField,
    setFieldValue,
    setShowErrorBanner,
  };
};

export { useCreateOrRerunCourse };
