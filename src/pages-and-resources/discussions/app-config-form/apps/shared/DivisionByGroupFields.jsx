import React, { useEffect, useContext } from 'react';
import { useIntl } from '@openedx/frontend-base';
import {
  Form,
  TransitionReplace,
  Hyperlink,
  Alert,
} from '@openedx/paragon';
import { AppContext } from '@edx/frontend-platform/react';
import { FieldArray, useFormikContext } from 'formik';
import size from 'lodash/size';
import { useParams } from 'react-router-dom';
import FormSwitchGroup from '../../../../../generic/FormSwitchGroup';
import messages from '../../messages';
import AppConfigFormDivider from './AppConfigFormDivider';
import { OpenedXConfigFormContext } from '../openedx/OpenedXConfigFormProvider';

const DivisionByGroupFields = () => {
  const intl = useIntl();
  const { validDiscussionTopics } = useContext(OpenedXConfigFormContext);
  const {
    handleChange,
    handleBlur,
    values: appConfig,
    setFieldValue,
  } = useFormikContext();
  const {
    divideDiscussionIds,
    discussionTopics,
    divideByCohorts,
    divideCourseTopicsByCohorts,
    cohortsEnabled,
  } = appConfig;

  const { courseId } = useParams();
  // FB-TODO(pages-and-resources): AppContext is gone: read config with getSiteConfig() or getAuthoringConfig()
  const { config } = useContext(AppContext);
  const learningCourseURL = `${config.LMS_BASE_URL}/courses/${courseId}/instructor`;

  useEffect(() => {
    if (divideByCohorts) {
      if (!divideCourseTopicsByCohorts && size(discussionTopics) !== size(divideDiscussionIds)) {
        // eslint-disable-next-line @typescript-eslint/no-floating-promises
        setFieldValue('divideDiscussionIds', discussionTopics.map(topic => topic.id));
      }
    } else {
      // eslint-disable-next-line @typescript-eslint/no-floating-promises
      setFieldValue('divideDiscussionIds', []);
      // eslint-disable-next-line @typescript-eslint/no-floating-promises
      setFieldValue('divideCourseTopicsByCohorts', false);
    }
  }, [
    divideByCohorts,
    divideCourseTopicsByCohorts,
  ]);

  const handleCheckBoxToggle = (event, push, remove) => {
    const { checked, value } = event.target;
    if (checked) {
      push(value);
    } else {
      remove(divideDiscussionIds.indexOf(value));
    }
  };

  const handleDivideCourseTopicsByCohortsToggle = (event) => {
    const { checked } = event.target;
    if (!checked) {
      // eslint-disable-next-line @typescript-eslint/no-floating-promises
      setFieldValue('divideDiscussionIds', []);
    }
    handleChange(event);
  };

  return (
    <>
      <h5 className="text-gray-500 mb-4 mt-4">
        {intl.formatMessage(messages.divisionByGroup)}
      </h5>
      {!cohortsEnabled
        && (
          <Alert className="bg-light-200 font-weight-normal h5" id="alert">
            {intl.formatMessage(messages.cohortsEnabled)}
            <Hyperlink destination={learningCourseURL} target="_blank">
              {intl.formatMessage(messages.instructorDashboard)}
            </Hyperlink>
          </Alert>
        )}
      <FormSwitchGroup
        onChange={handleChange}
        className="mt-2"
        onBlur={handleBlur}
        id="divideByCohorts"
        checked={cohortsEnabled === false ? cohortsEnabled : divideByCohorts}
        label={intl.formatMessage(messages.divideByCohortsLabel)}
        helpText={intl.formatMessage(messages.divideByCohortsHelp)}
        disabled={!cohortsEnabled}
      />
      <TransitionReplace>
        {(divideByCohorts && cohortsEnabled) ?
          (
            <React.Fragment key="open">
              <AppConfigFormDivider />
              <FormSwitchGroup
                onChange={(event) => handleDivideCourseTopicsByCohortsToggle(event)}
                onBlur={handleBlur}
                className="ml-4 mt-3"
                id="divideCourseTopicsByCohorts"
                checked={divideCourseTopicsByCohorts}
                label={intl.formatMessage(messages.divideCourseTopicsByCohortsLabel)}
                helpText={intl.formatMessage(messages.divideCourseTopicsByCohortsHelp)}
              />
              <TransitionReplace>
                {divideCourseTopicsByCohorts ?
                  (
                    <React.Fragment key="open">
                      <FieldArray
                        name="divideDiscussionIds"
                        render={({ push, remove }) => (
                          <Form.Group className="ml-4">
                            <Form.CheckboxSet
                              name="dividedTopics"
                              onChange={(event) => handleCheckBoxToggle(event, push, remove)}
                              onBlur={handleBlur}
                              defaultValue={divideDiscussionIds}
                            >
                              {validDiscussionTopics.map((topic) => (
                                topic.name ?
                                  (
                                    <Form.Checkbox
                                      key={`checkbox-${topic.id}`}
                                      id={`checkbox-${topic.id}`}
                                      value={topic.id}
                                    >
                                      {topic.name}
                                    </Form.Checkbox>
                                  ) :
                                  null
                              ))}
                            </Form.CheckboxSet>
                          </Form.Group>
                        )}
                      />
                    </React.Fragment>
                  ) :
                  <React.Fragment key="closed" />}
              </TransitionReplace>
            </React.Fragment>
          ) :
          <React.Fragment key="closed" />}
      </TransitionReplace>
    </>
  );
};

export default DivisionByGroupFields;
