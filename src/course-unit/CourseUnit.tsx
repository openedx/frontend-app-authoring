import { Link, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import type { MessageDescriptor } from 'react-intl';
import {
  Alert,
  Container,
  Button,
  TransitionReplace,
  Stack,
  Badge,
  Icon,
  OverlayTrigger,
  Tooltip,
} from '@openedx/paragon';
import { FormattedMessage, getSiteConfig, useIntl } from '@openedx/frontend-base';
import {
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  Lock,
  AccessTimeFilled,
  Groups,
  QuestionAnswer,
} from '@openedx/paragon/icons';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import { CONTENT_LIBRARY_PERMISSIONS } from '@src/authz/constants';
import { useUserPermissions } from '@src/authz/data/apiHooks';
import DraftIcon from '@src/generic/DraftIcon';
import { getLibraryId } from '@src/generic/key-utils';
import { getAuthoringPath } from '@src/paths';
import CourseAuthoringUnitSidebarSlot from '../slots/CourseAuthoringUnitSidebarSlot';

import SubHeader from '../generic/sub-header/SubHeader';
import AlertMessage from '../generic/alert-message';
import { PasteComponent } from '../generic/clipboard';
import { SavingErrorAlert } from '../generic/saving-error-alert';
import ConnectionErrorAlert from '../generic/ConnectionErrorAlert';
import Loading from '../generic/Loading';
import AddComponent from './add-component/AddComponent';
import HeaderTitle from './header-title/HeaderTitle';
import Breadcrumbs from './breadcrumbs/Breadcrumbs';
import Sequence from './course-sequence';
import { useCourseUnit, useHandleCreateNewCourseXBlock, useScrollToLastPosition } from './hooks';
import { CourseUnitProvider } from './CourseUnitContext';
import messages from './messages';
import { PasteNotificationAlert } from './clipboard';
import XBlockContainerIframe from './xblock-container-iframe';
import MoveModal from './move-modal';
import IframePreviewLibraryXBlockChanges from './preview-changes';
import CourseUnitHeaderActionsSlot from '../slots/CourseUnitHeaderActionsSlot';
import { UnitSidebarProvider } from './unit-sidebar/UnitSidebarContext';
import { UnitSidebarPagesProvider } from './unit-sidebar/UnitSidebarPagesContext';
import { UNIT_VISIBILITY_STATES } from './constants';
import { isUnitPageNewDesignEnabled } from './utils';
import { useHelpUrls } from '@src/help-urls/hooks';

const StatusBar = ({ courseUnit }: { courseUnit: any; }) => {
  const { selectedPartitionIndex, selectedGroupsLabel } = courseUnit.userPartitionInfo ?? {};
  const hasGroups = selectedPartitionIndex !== -1 && !Number.isNaN(selectedPartitionIndex) && selectedGroupsLabel;
  let groupsCount = 0;
  if (hasGroups) {
    groupsCount = selectedGroupsLabel.split(',').length;
  }

  let visibilityChipData = {
    variant: 'warning',
    className: 'draft-badge',
    text: messages.statusBarDraftNeverPublished,
    icon: DraftIcon,
  } as {
    variant: string;
    className?: string;
    text: MessageDescriptor;
    icon: React.ComponentType;
  };

  if (courseUnit.currentlyVisibleToStudents) {
    visibilityChipData = {
      variant: 'success',
      text: messages.statusBarLiveBadge,
      icon: CheckCircleIcon,
    };
  } else if (courseUnit.visibilityState === UNIT_VISIBILITY_STATES.staffOnly) {
    visibilityChipData = {
      variant: 'secondary',
      text: messages.statusBarStaffOnly,
      icon: Lock,
    };
  } else if (courseUnit.published) {
    visibilityChipData = {
      variant: 'info',
      text: messages.statusBarScheduledBadge,
      icon: AccessTimeFilled,
    };
  }

  return (
    <Stack direction="horizontal" gap={3}>
      <Badge
        variant={visibilityChipData.variant}
        className={`px-3 py-2 ${visibilityChipData.className || ''}`}
      >
        <Stack direction="horizontal" gap={2}>
          <Icon size="xs" src={visibilityChipData.icon} />
          <span className="badge-label">
            <FormattedMessage {...visibilityChipData.text} />
          </span>
        </Stack>
      </Badge>
      {courseUnit.published && courseUnit.hasChanges && (
        <Badge
          variant="warning"
          className="px-3 py-2 draft-badge"
        >
          <Stack direction="horizontal" gap={1}>
            <Icon size="xs" src={DraftIcon} />
            <span className="badge-label">
              <FormattedMessage {...messages.statusBarDraftChangesBadge} />
            </span>
          </Stack>
        </Badge>
      )}
      {groupsCount === 1 && (
        <Stack direction="horizontal" gap={1}>
          <Icon src={Groups} />
          <span>
            <FormattedMessage
              {...messages.statusBarGroupAccessOneGroup}
              values={{
                groupName: selectedGroupsLabel,
              }}
            />
          </span>
        </Stack>
      )}
      {groupsCount > 1 && (
        <OverlayTrigger
          placement="top"
          overlay={
            <Tooltip id="unit-group-access-tooltip">
              {selectedGroupsLabel}
            </Tooltip>
          }
        >
          <Stack direction="horizontal" gap={1}>
            <Icon src={Groups} />
            <span>
              <FormattedMessage
                {...messages.statusBarGroupAccessMultipleGroup}
                values={{
                  groupsCount,
                }}
              />
            </span>
          </Stack>
        </OverlayTrigger>
      )}
      {courseUnit.discussionEnabled && (
        <Stack direction="horizontal" gap={1}>
          <Icon src={QuestionAnswer} />
          <FormattedMessage {...messages.statusBarDiscussionsEnabled} />
        </Stack>
      )}
    </Stack>
  );
};

const CourseUnitPage = ({ courseId, blockId }: { courseId: string; blockId: string; }) => {
  const intl = useIntl();
  const { canEditCourseContent } = useCourseAuthoringContext();
  const urls = useHelpUrls(['syncLibraryUpdates']);

  const {
    courseUnit,
    isLoading,
    sequenceId,
    unitTitle,
    unitCategory,
    isLoadingFailed,
    isSavingFailed,
    savingErrorMessage,
    isTitleEditFormOpen,
    isUnitVerticalType,
    isUnitLegacyLibraryType,
    isSplitTestType,
    isProblemBankType,
    isGenericContainerType,
    staticFileNotices,
    currentlyVisibleToStudents,
    unitXBlockActions,
    sharedClipboardData,
    showPasteXBlock,
    showPasteUnit,
    handleTitleEditSubmit,
    headerNavigationsActions,
    handleTitleEdit,
    courseVerticalChildren,
    canPasteComponent,
    isMoveModalOpen,
    openMoveModal,
    closeMoveModal,
    movedXBlockParams,
    handleRollbackMovedXBlock,
    handleCloseXBlockMovedAlert,
    handleNavigateToTargetUnit,
    addComponentTemplateData,
  } = useCourseUnit({ courseId, blockId });

  const handleCreateNewCourseXBlock = useHandleCreateNewCourseXBlock({ blockId });

  const readOnly = !!courseUnit.readOnly;

  const upstreamRef: string | undefined = courseUnit.upstreamInfo?.upstreamRef;
  const upstreamLibraryId = upstreamRef ? getLibraryId(upstreamRef) : undefined;
  const { data: libraryPermissions } = useUserPermissions({
    canViewLibrary: {
      action: CONTENT_LIBRARY_PERMISSIONS.VIEW_LIBRARY,
      scope: upstreamLibraryId,
    },
  }, !!upstreamLibraryId);
  const canViewUpstreamLibrary = !!libraryPermissions?.canViewLibrary;

  useScrollToLastPosition();

  if (isLoading) {
    return (
      <main>
        <Loading />
      </main>
    );
  }

  if (isLoadingFailed) {
    return (
      <main>
        <Container size="xl" className="course-unit px-4 mt-4">
          <ConnectionErrorAlert />
        </Container>
      </main>
    );
  }

  return (
    <UnitSidebarProvider readOnly={readOnly}>
      <UnitSidebarPagesProvider>
        <Helmet>
          <title>{intl.formatMessage(messages.pageTitle, { unitTitle, siteName: getSiteConfig().siteName })}</title>
        </Helmet>
        <Container fluid className="course-unit px-4">
          {
            /*
             * The page's one `<main>`. The title, breadcrumbs and sequence navigation span both the content and the
             * sidebar, so `<main>` holds all of them, as on the outline and on Studio Home.
             */
          }
          <main className="course-unit-container mb-4 mt-5">
            <TransitionReplace>
              {movedXBlockParams.isSuccess ?
                (
                  <AlertMessage
                    key="xblock-moved-alert"
                    data-testid="xblock-moved-alert"
                    show={movedXBlockParams.isSuccess}
                    variant="success"
                    icon={CheckCircleIcon}
                    title={movedXBlockParams.isUndo
                      ? intl.formatMessage(messages.alertMoveCancelTitle)
                      : intl.formatMessage(messages.alertMoveSuccessTitle)}
                    description={movedXBlockParams.isUndo
                      ? intl.formatMessage(messages.alertMoveCancelDescription, { title: movedXBlockParams.title })
                      : intl.formatMessage(messages.alertMoveSuccessDescription, { title: movedXBlockParams.title })}
                    aria-hidden={movedXBlockParams.isSuccess}
                    dismissible
                    actions={movedXBlockParams.isUndo ? undefined : [
                      <Button
                        onClick={handleRollbackMovedXBlock}
                        key="xblock-moved-alert-undo-move-button"
                      >
                        {intl.formatMessage(messages.undoMoveButton)}
                      </Button>,
                      <Button
                        onClick={handleNavigateToTargetUnit}
                        key="xblock-moved-alert-new-location-button"
                      >
                        {intl.formatMessage(messages.newLocationButton)}
                      </Button>,
                    ]}
                    onClose={handleCloseXBlockMovedAlert}
                  />
                ) :
                null}
            </TransitionReplace>
            {courseUnit.upstreamInfo?.upstreamLink && (
              <AlertMessage
                description={intl.formatMessage(
                  messages.alertLibraryUnitReadOnlyText,
                  {
                    link: canViewUpstreamLibrary ?
                      (
                        // A router link to the page `upstreamLink` points to: the unit, in the library's units tab.
                        // It borrows `Alert.Link`'s class, because `Alert.Link`'s types do not take `to`.
                        <Link
                          className="alert-link"
                          to={getAuthoringPath(`/library/${upstreamLibraryId}/units/${upstreamRef}`)}
                        >
                          <FormattedMessage {...messages.alertLibraryUnitReadOnlyLinkText} />
                        </Link>
                      ) :
                      <FormattedMessage {...messages.alertLibraryUnitReadOnlyLinkText} />,
                    learnMore: (
                      <Alert.Link href={urls['syncLibraryUpdates']}>
                        <FormattedMessage {...messages.alertLibraryUnitReadOnlyLearnMoreText} />
                      </Alert.Link>
                    ),
                  },
                )}
                variant="info"
              />
            )}
            <SubHeader
              hideBorder
              title={
                <HeaderTitle
                  unitTitle={unitTitle}
                  isTitleEditFormOpen={isTitleEditFormOpen}
                  handleTitleEdit={handleTitleEdit}
                  handleTitleEditSubmit={handleTitleEditSubmit}
                />
              }
              breadcrumbs={
                <Breadcrumbs
                  courseId={courseId}
                  unitId={blockId}
                  parentUnitId={sequenceId}
                />
              }
              headerActions={
                <CourseUnitHeaderActionsSlot
                  courseId={courseId}
                  blockId={blockId}
                  category={unitCategory}
                  headerNavigationsActions={headerNavigationsActions}
                  unitTitle={unitTitle}
                  verticalBlocks={courseVerticalChildren.children}
                  isPublished={courseUnit.published}
                />
              }
            />
            <div className="unit-header-status-bar h5 mt-2 mb-4 font-weight-normal">
              {isUnitPageNewDesignEnabled() && isUnitVerticalType && <StatusBar courseUnit={courseUnit} />}
            </div>
            {isUnitVerticalType && (
              <Sequence
                courseId={courseId}
                sequenceId={sequenceId}
                unitId={blockId}
                handleCreateNewCourseXBlock={handleCreateNewCourseXBlock}
                showPasteUnit={showPasteUnit}
              />
            )}
            <div className="sidebar-layout">
              <div className="flex-fill">
                {currentlyVisibleToStudents && (
                  <AlertMessage
                    className="course-unit__alert"
                    title={intl.formatMessage(messages.alertUnpublishedVersion)}
                    variant="warning"
                    icon={WarningIcon}
                  />
                )}
                {staticFileNotices && (
                  <PasteNotificationAlert
                    staticFileNotices={staticFileNotices}
                    courseId={courseId}
                  />
                )}
                {blockId && (
                  <XBlockContainerIframe
                    courseId={courseId}
                    blockId={blockId}
                    isUnitVerticalType={isUnitVerticalType}
                    unitXBlockActions={unitXBlockActions}
                    courseVerticalChildren={courseVerticalChildren.children}
                  />
                )}
                {canEditCourseContent && !readOnly && showPasteXBlock && canPasteComponent && isUnitVerticalType &&
                  sharedClipboardData
                  && /* istanbul ignore next */ (
                    <PasteComponent
                      clipboardData={sharedClipboardData}
                      onClick={
                        /* istanbul ignore next */
                        () => handleCreateNewCourseXBlock({ stagedContent: 'clipboard', parentLocator: blockId })
                      }
                      text={intl.formatMessage(messages.pasteButtonText)}
                    />
                  )}
                {canEditCourseContent && !readOnly && blockId && (
                  <AddComponent
                    parentLocator={blockId}
                    isSplitTestType={isSplitTestType}
                    isUnitVerticalType={isUnitVerticalType}
                    isProblemBankType={isProblemBankType}
                    isGenericContainerType={isGenericContainerType}
                    handleCreateNewCourseXBlock={handleCreateNewCourseXBlock}
                    addComponentTemplateData={addComponentTemplateData}
                  />
                )}
                <MoveModal
                  isOpenModal={isMoveModalOpen}
                  openModal={openMoveModal}
                  closeModal={closeMoveModal}
                  courseId={courseId}
                />
                <IframePreviewLibraryXBlockChanges />
              </div>
              {!isUnitLegacyLibraryType && (
                <CourseAuthoringUnitSidebarSlot
                  courseId={courseId}
                  blockId={blockId}
                  unitTitle={unitTitle}
                  xBlocks={courseVerticalChildren.children}
                  readOnly={readOnly}
                  isUnitVerticalType={isUnitVerticalType}
                  isSplitTestType={isSplitTestType}
                />
              )}
            </div>
          </main>
        </Container>
        <div className="alert-toast">
          <SavingErrorAlert
            isQueryFailed={isSavingFailed}
            errorMessage={savingErrorMessage}
          />
        </div>
      </UnitSidebarPagesProvider>
    </UnitSidebarProvider>
  );
};

const CourseUnit = () => {
  const { blockId } = useParams();
  const { courseId } = useCourseAuthoringContext();

  if (courseId === undefined) {
    // istanbul ignore next - This shouldn't be possible; it's just here to satisfy the type checker.
    throw new Error('Error: route is missing courseId.');
  }

  if (blockId === undefined) {
    // istanbul ignore next - This shouldn't be possible; it's just here to satisfy the type checker.
    throw new Error('Error: route is missing blockId.');
  }

  return (
    <CourseUnitProvider blockId={blockId}>
      <CourseUnitPage courseId={courseId} blockId={blockId} />
    </CourseUnitProvider>
  );
};

export default CourseUnit;
