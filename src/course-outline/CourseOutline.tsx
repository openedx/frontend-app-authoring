import { useState, useEffect, useCallback, useMemo } from 'react';
import { getSiteConfig, useIntl } from '@openedx/frontend-base';
import {
  Container,
  Row,
  TransitionReplace,
  Toast,
  Button,
  ActionRow,
} from '@openedx/paragon';
import { Helmet } from 'react-helmet';
import { CheckCircle as CheckCircleIcon, CloseFullscreen, OpenInFull } from '@openedx/paragon/icons';

import { useLocation, useNavigate } from 'react-router-dom';
import CourseAuthoringOutlineSidebarSlot from '@src/slots/CourseAuthoringOutlineSidebarSlot';

import { LoadingSpinner } from '@src/generic/Loading';
import { RequestStatus } from '@src/data/constants';
import SubHeader from '@src/generic/sub-header/SubHeader';
import InternetConnectionAlert from '@src/generic/internet-connection-alert';

import AlertMessage from '@src/generic/alert-message';
import CourseOutlineHeaderActionsSlot from '@src/slots/CourseOutlineHeaderActionsSlot';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import LegacyLibContentBlockAlert from '@src/course-libraries/LegacyLibContentBlockAlert';
import { ContainerType } from '@src/generic/key-utils';
import {
  useCreateCourseBlock,
  usePasteItem,
  useSetVideoSharingOption,
  useDismissNotification,
  useRestartIndexingOnCourse,
} from '@src/course-outline/data';
import { useCourseOutlineContext } from './CourseOutlineContext';
import { useHighlightsModal, useConfigureDialog } from './state';
import { COURSE_BLOCK_NAMES } from './constants';

import PageAlerts from './page-alerts/PageAlerts';

import OutlineTree from './OutlineTree';
import OutlineModals from './OutlineModals';

import messages from './messages';
import headerMessages from './header-navigations/messages';
import { getTagsExportFile } from './data';
import { StatusBar } from './status-bar/StatusBar';

const CourseOutline = () => {
  const intl = useIntl();
  const location = useLocation();
  const navigate = useNavigate();
  const {
    courseId,
    canEditCourseContent,
    isLoadingPermissions,
  } = useCourseAuthoringContext();
  const {
    courseUsageKey,
    sections,
    previewSections,
    cancelReorderPreview,
    commitSectionReorder,
    commitSubsectionReorder,
    commitUnitReorder,
    dismissError,
    courseActions,
    savingStatus,
    statusBarData,
    isCustomRelativeDatesActive,
    isLoading,
    isLoadingDenied,
    courseName,
    errors,
    loadingStatus,
    outlineIndexData,
    openDeleteModal,
  } = useCourseOutlineContext();

  const highlightsModal = useHighlightsModal(courseId);
  const configureDialog = useConfigureDialog(courseId);

  const reindexLink = outlineIndexData?.reindexLink;
  const lmsLink = outlineIndexData?.lmsLink;
  const notificationDismissUrl = outlineIndexData?.notificationDismissUrl;
  const discussionsSettings = outlineIndexData?.discussionsSettings;
  const discussionsIncontextLearnmoreUrl = outlineIndexData?.discussionsIncontextLearnmoreUrl;
  const deprecatedBlocksInfo = outlineIndexData?.deprecatedBlocksInfo;
  const proctoringErrors = outlineIndexData?.proctoringErrors;
  const mfeProctoredExamSettingsUrl = outlineIndexData?.mfeProctoredExamSettingsUrl;

  const { reIndexLoadingStatus } = loadingStatus || {};

  const [isSectionsExpanded, setSectionsExpanded] = useState(true);
  const [isDisabledReindexButton, setDisableReindexButton] = useState(false);
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);

  const isInternetConnectionAlertFailed = savingStatus === RequestStatus.FAILED;
  const isReIndexShow = canEditCourseContent && Boolean(reindexLink);

  // The header's "+ Add" button creates course content, so gate its visibility behind the
  // edit permission. This is scoped to the header actions and leaves the outline tree unaffected.
  const headerCourseActions = useMemo(
    () => ({ ...courseActions, childAddable: canEditCourseContent && courseActions.childAddable }),
    [courseActions, canEditCourseContent],
  );

  const handleAddBlock = useCreateCourseBlock(courseId);
  const pasteMutation = usePasteItem(courseId);
  const videoSharingMutation = useSetVideoSharingOption(courseId);
  const dismissNotificationMutation = useDismissNotification(courseId);
  const reindexMutation = useRestartIndexingOnCourse(courseId);

  const handlePasteClipboardClick = useCallback((parentLocator: string, subsectionId: string, sectionId: string) => {
    pasteMutation.mutate({ parentLocator, subsectionId, sectionId });
  }, [pasteMutation]);

  const handleVideoSharingOptionChange = useCallback((value: string) => {
    videoSharingMutation.mutate(value);
  }, [videoSharingMutation]);

  const handleDismissNotification = useCallback(async () => {
    if (notificationDismissUrl) {
      try {
        await dismissNotificationMutation.mutateAsync(notificationDismissUrl);
      } catch {
        // Error handled via mutation derived state
      }
    }
  }, [notificationDismissUrl, dismissNotificationMutation]);

  const headerNavigationsActions = useMemo(() => ({
    handleNewSection: async () => {
      await handleAddBlock.mutateAsync({
        type: ContainerType.Chapter,
        parentLocator: courseUsageKey,
        displayName: COURSE_BLOCK_NAMES.chapter.name,
      });
    },
    handleReIndex: async () => {
      setDisableReindexButton(true);
      setShowSuccessAlert(false);
      try {
        if (reindexLink) {
          try {
            await reindexMutation.mutateAsync(reindexLink);
          } catch {
            // Error handled via useCourseOutlineReindexStatus mutation state
          }
        }
      } finally {
        setDisableReindexButton(false);
      }
    },
    handleExpandAll: () => {
      setSectionsExpanded((prevState) => !prevState);
    },
    lmsLink: lmsLink ?? '',
  }), [handleAddBlock, courseUsageKey, reindexLink, reindexMutation, lmsLink]);

  useEffect(() => {
    setShowSuccessAlert(reIndexLoadingStatus === RequestStatus.SUCCESSFUL);
  }, [reIndexLoadingStatus]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    // Wait for the course data to load before exporting tags.
    if (courseId && courseName && location.hash === '#export-tags') {
      setToastMessage(intl.formatMessage(messages.exportTagsCreatingToastMessage));
      getTagsExportFile(courseId, courseName).then(() => {
        setToastMessage(intl.formatMessage(messages.exportTagsSuccessToastMessage));
      }).catch(() => {
        setToastMessage(intl.formatMessage(messages.exportTagsErrorToastMessage));
      });

      // Drop the hash, so going back to this entry does not export again. Replace the entry through the router.
      // Setting the hash on `window.location` directly would add a history entry the router does not know about.
      navigate(
        { pathname: location.pathname, search: location.search },
        { replace: true, preventScrollReset: true },
      );
    }
  }, [location, courseId, courseName]);

  if (isLoading || isLoadingPermissions) {
    return (
      <main>
        <Row className="m-0 mt-4 justify-content-center">
          <LoadingSpinner />
        </Row>
      </main>
    );
  }

  if (isLoadingDenied) {
    return (
      <Container fluid className="px-3 mt-4">
        <main>
          <PageAlerts
            courseId={courseId}
            notificationDismissUrl={notificationDismissUrl}
            handleDismissNotification={handleDismissNotification}
            discussionsSettings={discussionsSettings}
            discussionsIncontextLearnmoreUrl={discussionsIncontextLearnmoreUrl}
            deprecatedBlocksInfo={deprecatedBlocksInfo}
            proctoringErrors={proctoringErrors}
            mfeProctoredExamSettingsUrl={mfeProctoredExamSettingsUrl}
            savingStatus={savingStatus}
            errors={errors}
            dismissError={dismissError}
          />
        </main>
      </Container>
    );
  }

  return (
    <>
      <Helmet>
        <title>
          {intl.formatMessage(messages.pageTitle, {
            headingTitle: intl.formatMessage(messages.headingTitle),
            courseName: courseName ?? '',
            siteName: getSiteConfig().siteName,
          })}
        </title>
      </Helmet>
      <Container fluid className="px-3">
        <main className="course-outline-container mb-4 mt-5">
          <PageAlerts
            courseId={courseId}
            notificationDismissUrl={notificationDismissUrl}
            handleDismissNotification={handleDismissNotification}
            discussionsSettings={discussionsSettings}
            discussionsIncontextLearnmoreUrl={discussionsIncontextLearnmoreUrl}
            deprecatedBlocksInfo={deprecatedBlocksInfo}
            proctoringErrors={proctoringErrors}
            mfeProctoredExamSettingsUrl={mfeProctoredExamSettingsUrl}
            savingStatus={savingStatus}
            errors={errors}
            dismissError={dismissError}
          />
          <LegacyLibContentBlockAlert courseId={courseId} />
          <TransitionReplace>
            {showSuccessAlert ?
              (
                <AlertMessage
                  key={intl.formatMessage(messages.alertSuccessAriaLabelledby)}
                  show={showSuccessAlert}
                  variant="success"
                  icon={CheckCircleIcon}
                  title={intl.formatMessage(messages.alertSuccessTitle)}
                  description={intl.formatMessage(messages.alertSuccessDescription)}
                  aria-hidden="true"
                  aria-labelledby={intl.formatMessage(messages.alertSuccessAriaLabelledby)}
                  aria-describedby={intl.formatMessage(messages.alertSuccessAriaDescribedby)}
                />
              ) :
              null}
          </TransitionReplace>
          <SubHeader
            title={courseName ?? ''}
            subtitle={intl.formatMessage(messages.headingSubtitle)}
            hideBorder
            headerActions={
              <CourseOutlineHeaderActionsSlot
                courseId={courseId}
                isReIndexShow={isReIndexShow}
                isSectionsExpanded={isSectionsExpanded}
                headerNavigationsActions={headerNavigationsActions}
                isDisabledReindexButton={isDisabledReindexButton}
                hasSections={Boolean(sections.length)}
                courseActions={headerCourseActions}
                errors={errors}
                sections={sections}
              />
            }
          />
          <StatusBar
            courseId={courseId}
            isLoading={isLoading}
            statusBarData={statusBarData}
            openEnableHighlightsModal={highlightsModal.openEnableHighlightsModal}
            handleVideoSharingOptionChange={handleVideoSharingOptionChange}
          />
          <hr className="mt-4 mb-0 w-100 text-light-400" />
          <div className="sidebar-layout">
            <div className="flex-fill">
              <article>
                <div>
                  <ActionRow className="mt-3">
                    {Boolean(sections.length) && (
                      <Button
                        variant="outline-primary"
                        id="expand-collapse-all-button"
                        data-testid="expand-collapse-all-button"
                        iconBefore={isSectionsExpanded ? CloseFullscreen : OpenInFull}
                        onClick={headerNavigationsActions.handleExpandAll}
                      >
                        {isSectionsExpanded
                          ? intl.formatMessage(headerMessages.collapseAllButton)
                          : intl.formatMessage(headerMessages.expandAllButton)}
                      </Button>
                    )}
                  </ActionRow>
                  <OutlineTree
                    sections={sections}
                    courseActions={courseActions}
                    courseUsageKey={courseUsageKey}
                    hasOutlineIndexError={!!errors?.outlineIndexApi}
                    isCustomRelativeDatesActive={isCustomRelativeDatesActive}
                    isSectionsExpanded={isSectionsExpanded}
                    isSelfPaced={statusBarData.isSelfPaced}
                    discussionsSettings={discussionsSettings}
                    previewSections={previewSections}
                    cancelReorderPreview={cancelReorderPreview}
                    commitSectionReorder={commitSectionReorder}
                    commitSubsectionReorder={commitSubsectionReorder}
                    commitUnitReorder={commitUnitReorder}
                    handleOpenHighlightsModal={highlightsModal.handleOpenHighlightsModal}
                    openConfigureModal={configureDialog.handleOpenConfigureModal}
                    openDeleteModal={openDeleteModal}
                    handlePasteClipboardClick={handlePasteClipboardClick}
                  />
                </div>
              </article>
            </div>
            <CourseAuthoringOutlineSidebarSlot
              courseId={courseId}
              courseName={courseName ?? ''}
              sections={sections}
            />
          </div>
        </main>
        <OutlineModals
          highlights={highlightsModal}
          configure={configureDialog}
        />
      </Container>
      <div className="alert-toast">
        <InternetConnectionAlert
          isFailed={isInternetConnectionAlertFailed}
          isQueryPending={savingStatus === RequestStatus.PENDING}
        />
      </div>
      {toastMessage && (
        <Toast
          show
          onClose={/* istanbul ignore next: toast dismissal, trivial setState */ () => setToastMessage(null)}
          data-testid="taxonomy-toast"
        >
          {toastMessage}
        </Toast>
      )}
    </>
  );
};

export default CourseOutline;
