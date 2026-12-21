import React, {
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { useNavigate, useParams } from 'react-router-dom';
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
import { PagesAndResourcesContext } from '@src/pages-and-resources/PagesAndResourcesProvider';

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
  const navigate = useNavigate();
  const { path: pagesAndResourcesPath } = useContext(PagesAndResourcesContext);
  const { courseDetails, canChangeProviders } = useCourseAuthoringContext();
  const {
    courseId,
    path: discussionsPath,
    hasValidationError,
    selectApp,
    saveSettings,
  } = useDiscussionsContext();
  const { appId } = useParams();

  // These are the same queries that the current step loads, so a failure to load either one
  // replaces the whole modal with an error.
  const providersQuery = useDiscussionsProviders(courseId);
  const settingsQuery = useDiscussionsSettings(courseId, appId);

  const startStep = appId ? SETTINGS_STEP : SELECTION_STEP;
  const [currentStep, setCurrentStep] = useState(startStep);

  useEffect(() => {
    setCurrentStep(appId ? SETTINGS_STEP : SELECTION_STEP);
  }, [appId]);

  const handleClose = useCallback(() => {
    navigate(pagesAndResourcesPath);
  }, [pagesAndResourcesPath]);

  const handleBack = useCallback(() => {
    // Keep the provider that was being configured selected in the list.
    if (appId) {
      selectApp(appId);
    }
    navigate(discussionsPath);
  }, [appId, discussionsPath]);

  if (!courseDetails) {
    return <Loading />;
  }

  // A permission error when saving also hides the whole interface.
  if ([providersQuery.error, settingsQuery.error, saveSettings.error].some(isDenied)) {
    return (
      <FullscreenModal
        className="bg-light-200"
        title={intl.formatMessage(messages.configure)}
        onClose={handleClose}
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
        onClose={handleClose}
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
          onClose={handleClose}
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

const DiscussionsSettings = () => {
  const { path: pagesAndResourcesPath } = useContext(PagesAndResourcesContext);
  const { courseId } = useCourseAuthoringContext();

  return (
    <DiscussionsProvider courseId={courseId} path={`${pagesAndResourcesPath}/discussion`}>
      <DiscussionsSettingsModal />
    </DiscussionsProvider>
  );
};

export default DiscussionsSettings;
