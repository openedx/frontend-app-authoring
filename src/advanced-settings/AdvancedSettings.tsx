import { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import {
  Container,
  Button,
  Layout,
  StatefulButton,
  TransitionReplace,
} from '@openedx/paragon';
import { CheckCircle, Info, Warning } from '@openedx/paragon/icons';
import { FormattedMessage, getSiteConfig, useIntl } from '@openedx/frontend-base';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import { useCourseUserPermissions } from '@src/authz/hooks';
import { getAdvancedSettingsPermissions } from '@src/authz/permissionHelpers';
import PermissionDeniedAlert from '@src/generic/PermissionDeniedAlert';
import ViewOnlyPermissionsAlert from '@src/generic/ViewOnlyPermissionsAlert';
import AlertProctoringError from '@src/generic/AlertProctoringError';
import { LoadingSpinner } from '@src/generic/Loading';
import InternetConnectionAlert from '@src/generic/internet-connection-alert';
import { parseArrayOrObjectValues } from '@src/utils';
import { RequestStatus } from '@src/data/constants';
import { useCourseAdvancedSettings, useUpdateCourseAdvancedSettings } from '@src/data/apiHooks';
import SubHeader from '@src/generic/sub-header/SubHeader';
import AlertMessage from '@src/generic/alert-message';
import Placeholder from '@src/editors/Placeholder';

import SettingCard from './setting-card/SettingCard';
import SettingsSidebar from './settings-sidebar/SettingsSidebar';
import validateAdvancedSettingsData from './utils';
import messages from './messages';
import ModalError from './modal-error/ModalError';
import { useProctoringExamErrors } from './data/apiHooks';

const sortSettingsByDisplayName = (settings: Record<string, any>): Record<string, any> => (
  Object.fromEntries(
    Object.entries(settings).sort(
      ([, v1], [, v2]) => v1.displayName.localeCompare(v2.displayName),
    ),
  )
);

const AdvancedSettings = () => {
  const intl = useIntl();
  const [saveSettingsPrompt, showSaveSettingsPrompt] = useState(false);
  const [showDeprecated, setShowDeprecated] = useState(false);
  const [errorModal, showErrorModal] = useState(false);
  const [editedSettings, setEditedSettings] = useState({});
  const [errorFields, setErrorFields] = useState([]);
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);
  const [isEditableState, setIsEditableState] = useState(false);
  const [hasInternetConnectionError, setInternetConnectionError] = useState(false);

  const { courseId, courseDetails } = useCourseAuthoringContext();

  const {
    isLoading: isLoadingUserPermissions,
    canViewAdvancedSettings,
    canManageAdvancedSettings,
  } = useCourseUserPermissions(courseId, getAdvancedSettingsPermissions(courseId));

  const {
    data: unsortedAdvancedSettingsData,
    isPending: isPendingSettingsStatus,
    failureReason: settingsStatusError,
  } = useCourseAdvancedSettings(courseId);
  const advancedSettingsData = useMemo(
    () => sortSettingsByDisplayName(unsortedAdvancedSettingsData ?? {}),
    [unsortedAdvancedSettingsData],
  );

  const { data: proctoringExamErrors } = useProctoringExamErrors(courseId);

  const updateMutation = useUpdateCourseAdvancedSettings(courseId);

  const {
    isPending: isQueryPending,
    isSuccess: isQuerySuccess,
    error: queryError,
  } = updateMutation;

  const isLoading = isPendingSettingsStatus || isLoadingUserPermissions;
  const updateSettingsButtonState = {
    labels: {
      default: intl.formatMessage(messages.buttonSaveText),
      pending: intl.formatMessage(messages.buttonSavingText),
    },
    disabledStates: ['pending'],
  };

  const proctoringErrors = proctoringExamErrors?.proctoringErrors;
  const mfeProctoredExamSettingsUrl = proctoringExamErrors?.mfeProctoredExamSettingsUrl;

  useEffect(() => {
    if (isQuerySuccess) {
      setShowSuccessAlert(true);
      setIsEditableState(false);
      setTimeout(() => setShowSuccessAlert(false), 15000);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showSaveSettingsPrompt(false);
    } else if (queryError && !hasInternetConnectionError) {
      // @ts-ignore
      setErrorFields(queryError?.response?.data ?? []);
      showErrorModal(true);
    }
  }, [isQuerySuccess, queryError]);

  if (isLoading) {
    return (
      <main className="row justify-content-center m-6">
        <LoadingSpinner />
      </main>
    );
  }

  if (!canViewAdvancedSettings) {
    return (
      <main>
        <PermissionDeniedAlert />
      </main>
    );
  }

  if (settingsStatusError?.response?.status === 403) {
    return (
      <main className="row justify-content-center m-6">
        <Placeholder />
      </main>
    );
  }

  const handleResetSettingsValues = () => {
    setIsEditableState(false);
    showErrorModal(false);
    setEditedSettings({});
    showSaveSettingsPrompt(false);
  };

  const handleSettingBlur = () => {
    validateAdvancedSettingsData(editedSettings, setErrorFields, setEditedSettings);
  };

  const handleUpdateAdvancedSettingsData = () => {
    const isValid = validateAdvancedSettingsData(editedSettings, setErrorFields, setEditedSettings);
    if (isValid) {
      setShowSuccessAlert(false);
      updateMutation.mutate(parseArrayOrObjectValues(editedSettings));
    } else {
      showSaveSettingsPrompt(false);
      showErrorModal(!errorModal);
    }
  };

  /* istanbul ignore next */
  const handleInternetConnectionFailed = () => {
    setInternetConnectionError(true);
    showSaveSettingsPrompt(false);
    setShowSuccessAlert(false);
  };

  const handleManuallyChangeClick = (setToState) => {
    showErrorModal(setToState);
    showSaveSettingsPrompt(true);
  };

  return (
    <>
      <Helmet>
        <title>
          {intl.formatMessage(messages.pageTitle, {
            headingTitle: intl.formatMessage(messages.headingTitle),
            courseName: courseDetails?.name ?? '',
            siteName: getSiteConfig().siteName,
          })}
        </title>
      </Helmet>
      <Container as="main" size="xl" className="advanced-settings px-4">
        <div className="setting-header mt-5">
          {(proctoringErrors && proctoringErrors.length > 0) && (
            <AlertProctoringError
              icon={Info}
              proctoringErrorsData={proctoringErrors}
              aria-hidden="true"
              aria-labelledby={intl.formatMessage(messages.alertProctoringAriaLabelledby)}
              aria-describedby={intl.formatMessage(messages.alertProctoringDescribedby)}
            >
              {/* Empty children to satisfy the type checker */}
              {/* eslint-disable-next-line react/jsx-no-useless-fragment */}
              <></>
            </AlertProctoringError>
          )}
          <TransitionReplace>
            {showSuccessAlert ?
              (
                <AlertMessage
                  key={intl.formatMessage(messages.alertSuccessAriaLabelledby)}
                  show={showSuccessAlert}
                  variant="success"
                  icon={CheckCircle}
                  title={intl.formatMessage(messages.alertSuccess)}
                  description={intl.formatMessage(messages.alertSuccessDescriptions)}
                  aria-hidden="true"
                  aria-labelledby={intl.formatMessage(messages.alertSuccessAriaLabelledby)}
                  aria-describedby={intl.formatMessage(messages.alertSuccessAriaDescribedby)}
                />
              ) :
              null}
          </TransitionReplace>
        </div>
        <section className="setting-items mb-4">
          <Layout
            lg={[{ span: 9 }, { span: 3 }]}
            md={[{ span: 9 }, { span: 3 }]}
            sm={[{ span: 9 }, { span: 3 }]}
            xs={[{ span: 9 }, { span: 3 }]}
            xl={[{ span: 9 }, { span: 3 }]}
          >
            <Layout.Element>
              <SubHeader
                subtitle={intl.formatMessage(messages.headingSubtitle)}
                title={intl.formatMessage(messages.headingTitle)}
                contentTitle={intl.formatMessage(messages.policy)}
                banner={!canManageAdvancedSettings ? <ViewOnlyPermissionsAlert /> : null}
              />
              <article>
                <div>
                  <section className="setting-items-policies">
                    <div className="small">
                      <FormattedMessage
                        id="course-authoring.advanced-settings.policies.description"
                        defaultMessage="{notice} Do not modify these policies unless you are familiar with their purpose."
                        values={{ notice: <strong>Warning:</strong> }}
                      />
                    </div>
                    <div className="setting-items-deprecated-setting">
                      <Button
                        variant={showDeprecated ? 'outline-brand' : 'tertiary'}
                        onClick={() => setShowDeprecated(!showDeprecated)}
                        size="sm"
                      >
                        <FormattedMessage
                          id="course-authoring.advanced-settings.deprecated.button.text"
                          defaultMessage="{visibility} deprecated settings"
                          values={{
                            visibility: showDeprecated ?
                              intl.formatMessage(messages.deprecatedButtonHideText)
                              : intl.formatMessage(messages.deprecatedButtonShowText),
                          }}
                        />
                      </Button>
                    </div>
                    <ul className="setting-items-list p-0">
                      {Object.keys(advancedSettingsData).map((settingName) => {
                        const settingData = advancedSettingsData[settingName];
                        if (settingData.deprecated && !showDeprecated) {
                          return null;
                        }
                        return (
                          <SettingCard
                            key={settingName}
                            settingData={settingData}
                            name={settingName}
                            showSaveSettingsPrompt={showSaveSettingsPrompt}
                            saveSettingsPrompt={saveSettingsPrompt}
                            setEdited={setEditedSettings}
                            handleBlur={handleSettingBlur}
                            isEditableState={isEditableState}
                            setIsEditableState={setIsEditableState}
                            disabled={!canManageAdvancedSettings}
                          />
                        );
                      })}
                    </ul>
                  </section>
                </div>
              </article>
            </Layout.Element>
            <Layout.Element>
              <SettingsSidebar
                courseId={courseId}
                proctoredExamSettingsUrl={mfeProctoredExamSettingsUrl}
              />
            </Layout.Element>
          </Layout>
        </section>
      </Container>
      <div className="alert-toast">
        {isQueryPending && (
          <InternetConnectionAlert
            isFailed={Boolean(queryError)}
            isQueryPending={isQueryPending}
            onInternetConnectionFailed={handleInternetConnectionFailed}
          />
        )}
        <AlertMessage
          show={saveSettingsPrompt}
          aria-hidden={saveSettingsPrompt}
          aria-labelledby={intl.formatMessage(messages.alertWarningAriaLabelledby)}
          aria-describedby={intl.formatMessage(messages.alertWarningAriaDescribedby)}
          role="dialog"
          actions={[
            !isQueryPending ?
              (
                <Button key="cancelBtn" variant="tertiary" onClick={handleResetSettingsValues}>
                  {intl.formatMessage(messages.buttonCancelText)}
                </Button>
              ) :
              /* istanbul ignore next */ null,
            <StatefulButton
              key="statefulBtn"
              onClick={handleUpdateAdvancedSettingsData}
              state={isQueryPending ? RequestStatus.PENDING : 'default'}
              {...updateSettingsButtonState}
            />,
          ].filter((action): action is JSX.Element => action !== null)}
          variant="warning"
          icon={Warning}
          title={intl.formatMessage(messages.alertWarning)}
          description={intl.formatMessage(messages.alertWarningDescriptions)}
        />
      </div>
      <ModalError
        isError={errorModal}
        showErrorModal={(setToState) => handleManuallyChangeClick(setToState)}
        handleUndoChanges={handleResetSettingsValues}
        settingsData={advancedSettingsData}
        errorList={errorFields.length > 0 ? errorFields : []}
      />
    </>
  );
};

export default AdvancedSettings;
