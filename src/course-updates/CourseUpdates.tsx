import { Helmet } from 'react-helmet';
import { getSiteConfig, useIntl } from '@openedx/frontend-base';
import {
  ActionRow,
  Button,
  Container,
  Layout,
} from '@openedx/paragon';
import { Add as AddIcon, ErrorOutline as ErrorIcon } from '@openedx/paragon/icons';
import SubHeader from '@src/generic/sub-header/SubHeader';
import InternetConnectionAlert from '@src/generic/internet-connection-alert';
import ConnectionErrorAlert from '@src/generic/ConnectionErrorAlert';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import PermissionDeniedAlert from '@src/generic/PermissionDeniedAlert';
import ViewOnlyPermissionsAlert from '@src/generic/ViewOnlyPermissionsAlert';
import CourseHandouts from './course-handouts/CourseHandouts';
import CourseUpdate from './course-update/CourseUpdate';
import DeleteModal from './delete-modal/DeleteModal';
import UpdateForm from './update-form/UpdateForm';
import { REQUEST_TYPES } from './constants';
import messages from './messages';
import { useCourseUpdates } from './hooks';
import AlertMessage from '@src/generic/alert-message';
import { getCourseUpdatesPermissions } from '@src/authz/permissionHelpers';
import { useCourseUserPermissions } from '@src/authz/hooks';
import Loading from '@src/generic/Loading';

const CourseUpdates = () => {
  const intl = useIntl();
  const { courseId, courseDetails } = useCourseAuthoringContext();

  const {
    requestType,
    courseUpdates,
    courseHandouts,
    courseUpdatesInitialValues,
    isMainFormOpen,
    isInnerFormOpen,
    isUpdateFormOpen,
    isDeleteModalOpen,
    closeUpdateForm,
    closeDeleteModal,
    handleUpdatesSubmit,
    handleOpenUpdateForm,
    handleOpenDeleteForm,
    handleDeleteUpdateSubmit,
    errors,
    anyStatusFailed,
    anyStatusDenied,
    anyStatusInProgress,
    anyStatusPending,
  } = useCourseUpdates({ courseId });

  const {
    isLoading: isLoadingPermissions,
    canViewCourseUpdates,
    canManageCourseUpdates,
  } = useCourseUserPermissions(courseId, getCourseUpdatesPermissions(courseId));

  // The page has one `<main>` in every state.
  if (!isLoadingPermissions && !canManageCourseUpdates && !canViewCourseUpdates) {
    return (
      <main>
        <PermissionDeniedAlert />
      </main>
    );
  }
  if (anyStatusDenied) {
    return (
      <Container as="main" size="xl" className="course-unit px-4 mt-4">
        <ConnectionErrorAlert />
      </Container>
    );
  }
  if (isLoadingPermissions) {
    return (
      <main>
        <Loading />
      </main>
    );
  }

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
      <Container as="main" size="xl" className="px-4 pt-4">
        <section className="setting-items mb-4">
          {errors.loadingUpdates && (
            <AlertMessage
              title={intl.formatMessage(messages.loadingUpdatesErrorTitle)}
              description={intl.formatMessage(messages.loadingUpdatesErrorDescription, { courseId })}
              variant="danger"
              icon={ErrorIcon}
            />
          )}
          {errors.loadingHandouts && (
            <AlertMessage
              title={intl.formatMessage(messages.loadingHandoutsErrorTitle)}
              description={intl.formatMessage(messages.loadingHandoutsErrorDescription, { courseId })}
              variant="danger"
              icon={ErrorIcon}
            />
          )}
          {errors.creatingUpdate && (
            <AlertMessage
              title={intl.formatMessage(messages.savingUpdatesErrorTitle)}
              description={intl.formatMessage(messages.savingNewUpdateErrorAlertDescription)}
              variant="danger"
              icon={ErrorIcon}
            />
          )}
          {errors.savingUpdates && (
            <AlertMessage
              title={intl.formatMessage(messages.savingUpdatesErrorTitle)}
              description={intl.formatMessage(messages.savingUpdatesErrorDescription)}
              variant="danger"
              icon={ErrorIcon}
            />
          )}
          {errors.deletingUpdates && (
            <AlertMessage
              title={intl.formatMessage(messages.deletingUpdatesErrorTitle)}
              description={intl.formatMessage(messages.deletingUpdatesErrorDescription)}
              variant="danger"
              icon={ErrorIcon}
            />
          )}
          {errors.savingHandouts && (
            <AlertMessage
              title={intl.formatMessage(messages.savingHandoutsErrorTitle)}
              description={intl.formatMessage(messages.savingHandoutsErrorDescription)}
              variant="danger"
              icon={ErrorIcon}
            />
          )}
          <Layout
            lg={[{ span: 12 }]}
            md={[{ span: 12 }]}
            sm={[{ span: 12 }]}
            xs={[{ span: 12 }]}
            xl={[{ span: 12 }]}
          >
            <Layout.Element className="mt-3">
              <article>
                <div>
                  <SubHeader
                    title={intl.formatMessage(messages.headingTitle)}
                    subtitle={intl.formatMessage(messages.headingSubtitle)}
                    instruction={intl.formatMessage(messages.sectionInfo)}
                    headerActions={canManageCourseUpdates ?
                      (
                        <Button
                          variant="primary"
                          iconBefore={AddIcon}
                          size="sm"
                          onClick={() => handleOpenUpdateForm(REQUEST_TYPES.add_new_update)}
                          disabled={isUpdateFormOpen || errors.loadingUpdates}
                        >
                          {intl.formatMessage(messages.newUpdateButton)}
                        </Button>
                      ) :
                      null}
                    hideBorder={!canManageCourseUpdates}
                  />
                  {!canManageCourseUpdates && <ViewOnlyPermissionsAlert />}
                  <section className="updates-section">
                    {isMainFormOpen && (
                      <UpdateForm
                        close={closeUpdateForm}
                        requestType={requestType}
                        onSubmit={handleUpdatesSubmit}
                        courseUpdatesInitialValues={courseUpdatesInitialValues}
                      />
                    )}
                    <div className="updates-container">
                      {courseUpdates.length > 0 && (
                        <div className="p-4.5">
                          {courseUpdates.map((courseUpdate, index) => (
                            isInnerFormOpen(courseUpdate.id) ?
                              (
                                <UpdateForm
                                  key={courseUpdate.id}
                                  close={closeUpdateForm}
                                  requestType={requestType}
                                  isInnerForm
                                  isFirstUpdate={index === 0}
                                  onSubmit={handleUpdatesSubmit}
                                  courseUpdatesInitialValues={courseUpdatesInitialValues}
                                />
                              ) :
                              (
                                <CourseUpdate
                                  key={courseUpdate.id}
                                  dateForUpdate={courseUpdate.date}
                                  contentForUpdate={courseUpdate.content}
                                  onEdit={() => handleOpenUpdateForm(REQUEST_TYPES.edit_update, courseUpdate)}
                                  onDelete={() => handleOpenDeleteForm(courseUpdate)}
                                  isDisabledButtons={isUpdateFormOpen}
                                  canEdit={canManageCourseUpdates}
                                  canDelete={canManageCourseUpdates}
                                />
                              )
                          ))}
                        </div>
                      )}
                      {!courseUpdates.length && (
                        <ActionRow>
                          <ActionRow.Spacer />
                          <span className="small mr-2">
                            {intl.formatMessage(messages.noCourseUpdates)}
                          </span>
                          {canManageCourseUpdates && (
                            <Button
                              variant="primary"
                              iconBefore={AddIcon}
                              size="sm"
                              onClick={() => handleOpenUpdateForm(REQUEST_TYPES.add_new_update)}
                              disabled={isUpdateFormOpen || errors.loadingUpdates}
                            >
                              {intl.formatMessage(messages.firstUpdateButton)}
                            </Button>
                          )}
                          <ActionRow.Spacer />
                        </ActionRow>
                      )}
                      <div className="updates-handouts-container">
                        <CourseHandouts
                          contentForHandouts={courseHandouts?.data || ''}
                          onEdit={() => handleOpenUpdateForm(REQUEST_TYPES.edit_handouts)}
                          isDisabledButtons={isUpdateFormOpen || errors.loadingHandouts}
                          canEdit={canManageCourseUpdates}
                        />
                      </div>
                      <DeleteModal
                        isOpen={isDeleteModalOpen}
                        close={closeDeleteModal}
                        onDeleteSubmit={handleDeleteUpdateSubmit}
                      />
                    </div>
                  </section>
                </div>
              </article>
            </Layout.Element>
          </Layout>
        </section>
      </Container>
      <div className="alert-toast">
        <InternetConnectionAlert
          isFailed={anyStatusFailed}
          isQueryPending={anyStatusInProgress || anyStatusPending}
          onInternetConnectionFailed={() => null}
        />
      </div>
    </>
  );
};

export default CourseUpdates;
