import React, {
  useCallback,
  useEffect,
  useState,
} from 'react';
import PropTypes from 'prop-types';
import { useIntl } from '@openedx/frontend-base';
import {
  Alert,
  Button,
  FullscreenModal,
  Stepper,
} from '@openedx/paragon';

import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import ConnectionErrorAlert from '@src/generic/ConnectionErrorAlert';
import PermissionDeniedAlert from '@src/generic/PermissionDeniedAlert';
import Loading from '@src/generic/Loading';

import messages from './messages';
import DiscussionsProvider, { useDiscussionsContext } from './DiscussionsProvider';
import { useDiscussionsProviders, useDiscussionsSettings } from './data/apiHooks';
import AppList from './app-list';
import AppConfigForm from './app-config-form';

const SELECTION_STEP = 'selection';
const SETTINGS_STEP = 'settings';

const isDenied = (error) => error?.response?.status === 403;

const DiscussionsSettingsModal = () => {
  const intl = useIntl();
  const { courseDetails, canChangeProviders } = useCourseAuthoringContext();
  const {
    courseId,
    configuredAppId: appId,
    showAppList,
    onClose,
    hasValidationError,
    selectApp,
    saveSettings,
  } = useDiscussionsContext();

  // These are the same queries that the current step loads, so a failure to load either one
  // replaces the whole modal with an error.
  const providersQuery = useDiscussionsProviders(courseId);
  const settingsQuery = useDiscussionsSettings(courseId, appId);

  const startStep = appId ? SETTINGS_STEP : SELECTION_STEP;
  const [currentStep, setCurrentStep] = useState(startStep);

  useEffect(() => {
    setCurrentStep(appId ? SETTINGS_STEP : SELECTION_STEP);
  }, [appId]);

  const handleBack = useCallback(() => {
    // Keep the provider that was being configured selected in the list.
    if (appId) {
      selectApp(appId);
    }
    showAppList();
  }, [appId, showAppList]);

  if (!courseDetails) {
    return <Loading />;
  }

  // A permission error when saving also hides the whole interface.
  if ([providersQuery.error, settingsQuery.error, saveSettings.error].some(isDenied)) {
    return (
      <FullscreenModal
        className="bg-light-200"
        title={intl.formatMessage(messages.configure)}
        onClose={onClose}
        isOpen
      >
        <PermissionDeniedAlert />
      </FullscreenModal>
    );
  }

  if (providersQuery.isError || settingsQuery.isError) {
    return (
      <FullscreenModal
        className="bg-light-200"
        title={intl.formatMessage(messages.configure)}
        onClose={onClose}
        isOpen
      >
        <ConnectionErrorAlert />
      </FullscreenModal>
    );
  }

  return (
    <AppConfigForm.Provider>
      <Stepper activeKey={currentStep}>
        <FullscreenModal
          className="bg-light-200"
          modalBodyClassName="px-sm-4"
          title={intl.formatMessage(messages.configure)}
          onClose={onClose}
          isOpen
          beforeBodyNode={<Stepper.Header className="border-bottom border-light" />}
          isOverflowVisible={false}
          footerNode={
            <>
              <Stepper.ActionRow eventKey={SELECTION_STEP}>
                <AppList.NextButton />
              </Stepper.ActionRow>
              <Stepper.ActionRow eventKey={SETTINGS_STEP}>
                <div className="d-flex w-100 justify-content-between">
                  <Button
                    variant="outline-primary"
                    onClick={handleBack}
                  >
                    {intl.formatMessage(messages.backButton)}
                  </Button>
                  <AppConfigForm.SaveButton />
                </div>
              </Stepper.ActionRow>
            </>
          }
        >
          <Stepper.Step
            eventKey={SELECTION_STEP}
            title={intl.formatMessage(messages.providerSelection)}
          >
            {!canChangeProviders && (
              <Alert variant="warning">
                {intl.formatMessage(messages.noProviderSwitchAfterCourseStarted)}
              </Alert>
            )}
            <AppList />
          </Stepper.Step>
          <Stepper.Step
            eventKey={SETTINGS_STEP}
            title={intl.formatMessage(messages.settings)}
            description={hasValidationError ? intl.formatMessage(messages.Incomplete) : ''}
            hasError={hasValidationError}
          >
            <AppConfigForm
              courseId={courseId}
            />
          </Stepper.Step>
        </FullscreenModal>
      </Stepper>
    </AppConfigForm.Provider>
  );
};

/**
 * The discussions settings form, the settings slot's widget for the `discussion` course app. It is a two-step wizard:
 * first the provider list, then a provider's settings. The step is kept in the URL, where the `provider` search param
 * names the provider whose settings show.
 */
const DiscussionsSettings = ({ courseId, onClose }) => (
  <DiscussionsProvider courseId={courseId} onClose={onClose}>
    <DiscussionsSettingsModal />
  </DiscussionsProvider>
);

DiscussionsSettings.propTypes = {
  courseId: PropTypes.string.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default DiscussionsSettings;
