import React from 'react';
import PropTypes from 'prop-types';
import { useParams, useNavigate } from 'react-router-dom';
import { useIntl } from '@openedx/frontend-base';

import ErrorAlert from '@src/editors/sharedComponents/ErrorAlerts/ErrorAlert';
import { getAuthoringPath } from '@src/paths';
import { loadCourseAppSettings } from '@src/widgets/course-apps';
import messages from './messages';

const PluginLoadFailedError = () => {
  const intl = useIntl();
  return <ErrorAlert isError>{intl.formatMessage(messages.errorShowingConfiguration)}</ErrorAlert>;
};

const SettingsComponent = ({ url }) => {
  const { appId } = useParams();
  const navigate = useNavigate();

  const LazyLoadedComponent = React.useMemo(
    () =>
      React.lazy(() =>
        loadCourseAppSettings(appId).catch((err) => {
          // If we couldn't load this plugin, log the details to the console.
          console.trace(err); // eslint-disable-line no-console
          return { default: PluginLoadFailedError };
        })
      ),
    [appId],
  );

  return (
    <React.Suspense fallback="...">
      <LazyLoadedComponent onClose={() => navigate(getAuthoringPath(url))} />
    </React.Suspense>
  );
};

SettingsComponent.propTypes = {
  url: PropTypes.string.isRequired,
};

export default SettingsComponent;
