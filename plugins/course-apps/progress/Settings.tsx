import { useIntl } from '@openedx/frontend-base';
import React from 'react';
import * as Yup from 'yup';
import FormSwitchGroup from '@src/generic/FormSwitchGroup';
import { useAppSetting } from '@src/utils';
import AppSettingsModal from '@src/pages-and-resources/app-settings-modal/AppSettingsModal';
import { useUpdateCourseAdvancedSettings } from '@src/data/apiHooks';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import { getAuthoringConfig } from '@src/config';
import messages from './messages';

const ProgressSettings = ({ onClose }: { onClose: () => void; }) => {
  const intl = useIntl();
  const { courseId } = useCourseAuthoringContext();
  const settingsName = 'disableProgressGraph';
  const { value: disableProgressGraph, isLoading, isError } = useAppSetting(settingsName);
  const updateCourseAdvancedSettingsMutation = useUpdateCourseAdvancedSettings(courseId);
  const showProgressGraphSetting =
    getAuthoringConfig().ENABLE_PROGRESS_GRAPH_SETTINGS.toString().toLowerCase() === 'true';

  const handleSettingsSave = async (values) => {
    if (showProgressGraphSetting) {
      try {
        await updateCourseAdvancedSettingsMutation.mutateAsync({
          [settingsName]: !values.enableProgressGraph,
        });
        return true;
      } catch {
        return false;
      }
    }
    return true;
  };

  return (
    <AppSettingsModal
      appId="progress"
      title={intl.formatMessage(messages.heading)}
      enableAppHelp={intl.formatMessage(messages.enableProgressHelp)}
      enableAppLabel={intl.formatMessage(messages.enableProgressLabel)}
      learnMoreText={intl.formatMessage(messages.enableProgressLink)}
      onClose={onClose}
      initialValues={{ enableProgressGraph: !disableProgressGraph }}
      validationSchema={{ enableProgressGraph: Yup.boolean() }}
      onSettingsSave={handleSettingsSave}
      isLoading={isLoading}
      isError={isError}
    >
      {({ handleChange, handleBlur, values }) => (
        showProgressGraphSetting && (
          <FormSwitchGroup
            id="enable-progress-graph"
            name="enableProgressGraph"
            label={intl.formatMessage(messages.enableGraphLabel)}
            helpText={intl.formatMessage(messages.enableGraphHelp)}
            onChange={handleChange}
            onBlur={handleBlur}
            checked={values.enableProgressGraph}
          />
        )
      )}
    </AppSettingsModal>
  );
};

export default ProgressSettings;
