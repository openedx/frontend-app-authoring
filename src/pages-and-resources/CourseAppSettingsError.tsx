import { useIntl } from '@openedx/frontend-base';

import ErrorAlert from '@src/editors/sharedComponents/ErrorAlerts/ErrorAlert';

import messages from './messages';

/** Shown in place of a course app's settings that are not there to show: none in this site, or failed to load. */
const CourseAppSettingsError = () => {
  const intl = useIntl();
  return <ErrorAlert isError>{intl.formatMessage(messages.errorShowingConfiguration)}</ErrorAlert>;
};

export default CourseAppSettingsError;
