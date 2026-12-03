import { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import {
  Alert,
  Container,
  Button,
  Layout,
  StatefulButton,
  TransitionReplace,
} from '@openedx/paragon';
import { CheckCircle, Info, Warning } from '@openedx/paragon/icons';
import { useIntl } from '@edx/frontend-platform/i18n';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import { useCourseUserPermissions } from '@src/authz/hooks';
import { getAdvancedSettingsPermissions } from '@src/authz/permissionHelpers';
import PermissionDeniedAlert from 'CourseAuthoring/generic/PermissionDeniedAlert';
import ViewOnlyPermissionsAlert from '@src/generic/ViewOnlyPermissionsAlert';
import AlertProctoringError from '@src/generic/AlertProctoringError';
import { LoadingSpinner } from '@src/generic/Loading';
import InternetConnectionAlert from '@src/generic/internet-connection-alert';
import { parseArrayOrObjectValues } from '@src/utils';
import { RequestStatus } from '@src/data/constants';
import { useCourseAdvancedSettings, useUpdateCourseAdvancedSettings } from '@src/data/apiHooks';
import SubHeader from '@src/generic/sub-header/SubHeader';
import AlertMessage from '@src/generic/alert-message';
import getPageHeadTitle from '@src/generic/utils';
import Placeholder from '@src/editors/Placeholder';

import SettingsSidebar from './settings-sidebar/SettingsSidebar';
import SettingsSection from './settings-section/SettingsSection';
import SettingsFilters from './settings-filters/SettingsFilters';
import validateAdvancedSettingsData from './utils';
import messages from './messages';
import ModalError from './modal-error/ModalError';
import { useProctoringExamErrors } from './data/apiHooks';
import {
  SETTINGS_CATEGORY_MAP,
  CATEGORY_ORDER,
  UNCATEGORIZED,
  CATEGORY_CONTENT_BLOCKS,
  CONTENT_BLOCKS_SUBCATEGORY_MAP,
  CONTENT_BLOCKS_SUBCATEGORY_ORDER,
} from './data/settingsCategories';
import type { SettingEntry } from './data/types';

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
  const [filterText, setFilterText] = useState('');
  const [expandAll, setExpandAll] = useState(true);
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
      setEditedSettings({});
      showSaveSettingsPrompt(false);
      setTimeout(() => setShowSuccessAlert(false), 15000);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (queryError && !hasInternetConnectionError) {
      // @ts-ignore
      setErrorFields(queryError?.response?.data ?? []);
      showErrorModal(true);
    }
  }, [isQuerySuccess, queryError, hasInternetConnectionError]);

  if (isLoading) {
    return (
      <div className="row justify-content-center m-6">
        <LoadingSpinner />
      </div>
    );
  }

  if (!canViewAdvancedSettings) {
    return <PermissionDeniedAlert />;
  }

  if (settingsStatusError?.response?.status === 403) {
    return (
      <div className="row justify-content-center m-6">
        <Placeholder />
      </div>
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

  const groupSettingsByCategory = (settingsData, filter) => {
    const query = filter.toLowerCase().trim();
    const groups = {};

    Object.entries(settingsData).forEach(([key, value]) => {
      if (query) {
        const matchesKey = key.toLowerCase().includes(query);
        const matchesName = ((value as any).displayName || '').toLowerCase().includes(query);
        if (!matchesKey && !matchesName) {
          return;
        }
      }
      const category = SETTINGS_CATEGORY_MAP[key] || UNCATEGORIZED;
      if (!groups[category]) {
        groups[category] = [];
      }
      groups[category].push([key, value]);
    });

    const ordered = {};
    CATEGORY_ORDER.forEach((cat) => {
      if (groups[cat]) {
        ordered[cat] = groups[cat];
      }
    });
    Object.keys(groups).forEach((cat) => {
      if (!ordered[cat]) {
        ordered[cat] = groups[cat];
      }
    });
    return ordered;
  };

  return (
    <>
      <Helmet>
        <title>
          {getPageHeadTitle(courseDetails?.name ?? '', intl.formatMessage(messages.headingTitle))}
        </title>
      </Helmet>
      <Container size="xl" className="advanced-settings px-4">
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
                headerClassName="pb-4"
                banner={!canManageAdvancedSettings ? <ViewOnlyPermissionsAlert /> : null}
              />
              <article>
                <div>
                  <section className="setting-items-policies">
                    <SettingsFilters
                      filterText={filterText}
                      onFilterChange={setFilterText}
                      showDeprecated={showDeprecated}
                      onDeprecatedChange={setShowDeprecated}
                      expandAll={expandAll}
                      onExpandAllChange={setExpandAll}
                    />
                    {(() => {
                      const grouped = groupSettingsByCategory(advancedSettingsData, filterText);
                      const entries = Object.entries(grouped);
                      if (filterText.trim() && entries.length === 0) {
                        return (
                          <Alert variant="info">
                            {intl.formatMessage(messages.noSearchResults, { query: filterText.trim() })}
                          </Alert>
                        );
                      }
                      return entries.map(([category, settingsEntries]) => (
                        <SettingsSection
                          key={category}
                          category={category}
                          settingsEntries={settingsEntries as SettingEntry[]}
                          showDeprecated={showDeprecated}
                          showSaveSettingsPrompt={showSaveSettingsPrompt}
                          saveSettingsPrompt={saveSettingsPrompt}
                          setEditedSettings={setEditedSettings}
                          handleSettingBlur={handleSettingBlur}
                          isEditableState={isEditableState}
                          setIsEditableState={setIsEditableState}
                          disabled={!canManageAdvancedSettings}
                          forceOpen={filterText.trim() !== ''}
                          expandAll={expandAll}
                          subcategoryMap={category === CATEGORY_CONTENT_BLOCKS ? CONTENT_BLOCKS_SUBCATEGORY_MAP : null}
                          subcategoryOrder={category === CATEGORY_CONTENT_BLOCKS
                            ? CONTENT_BLOCKS_SUBCATEGORY_ORDER
                            : []}
                        />
                      ));
                    })()}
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
