import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import {
  Routes,
  Route,
  useNavigate,
  Link,
  Navigate,
} from 'react-router-dom';
import {
  FormattedMessage,
  getLinkProps,
  getSiteConfig,
  PageWrap,
  resolveRouteByRole,
  useIntl,
} from '@openedx/frontend-base';
import {
  ActionRow,
  Breadcrumb,
  Button,
  Layout,
  StatefulButton,
  Icon,
  useToggle,
  Image,
  ModalDialog,
  Container,
} from '@openedx/paragon';
import { Add, SpinnerSimple } from '@openedx/paragon/icons';
import Placeholder from '@src/editors/Placeholder';
import DraggableList, { SortableItem } from '@src/generic/DraggableList';
import ErrorAlert from '@src/editors/sharedComponents/ErrorAlerts/ErrorAlert';
import { RequestStatus } from '@src/data/constants';
import ViewOnlyPermissionsAlert from '@src/generic/ViewOnlyPermissionsAlert';
import { getPagePath } from '@src/utils';
import { useCourseUserPermissions } from '@src/authz/hooks';
import { getPagesAndResourcesPermissions } from '@src/authz/permissionHelpers';
import { learningCourseRole } from '@src/constants';

import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import {
  useCustomPages,
  useAddCustomPage,
  useDeleteCustomPage,
  useReorderCustomPages,
  useUpdateCustomPageName,
  useUpdateCustomPageVisibility,
} from './data/apiHooks';
import type { CustomPage } from './data/api';
import previewLmsStaticPages from './data/assets/previewLmsStaticPages.png';
import CustomPageCard from './CustomPageCard';
import messages from './messages';
import { getAuthoringPath } from '@src/paths';
import EditModal from './EditModal';

interface CustomPageEditorRouteProps {
  courseId: string;
  pageId?: string;
  isEditable: boolean;
  onClose: () => (content: any) => void;
}

const CustomPageEditorRoute = ({
  courseId,
  pageId,
  isEditable,
  onClose,
}: CustomPageEditorRouteProps) => {
  if (!isEditable) {
    return <Navigate to={getAuthoringPath(`/course/${courseId}/custom-pages`)} replace />;
  }
  if (!pageId) {
    return null;
  }
  return (
    <PageWrap>
      <EditModal courseId={courseId} pageId={pageId} onClose={onClose} />
    </PageWrap>
  );
};

/**
 * The course's URL in Learning, or `null` when Learning is not an app of this site. An external route for the role is
 * not used, because its URL is fixed and cannot carry the course ID.
 */
const getLearningCourseUrl = (courseId: string): string | null => {
  const learningCourse = resolveRouteByRole(learningCourseRole, { courseId });
  return learningCourse?.isInternal ? learningCourse.url : null;
};

const CustomPages = () => {
  const intl = useIntl();
  const navigate = useNavigate();
  const [orderedPages, setOrderedPages] = useState<CustomPage[]>([]);
  const [currentPage, setCurrentPage] = useState<string | undefined>();
  const [isOpen, open, close] = useToggle(false);
  const { courseId, courseDetails } = useCourseAuthoringContext();
  const {
    isLoading: isLoadingUserPermissions,
    canManagePagesAndResources,
  } = useCourseUserPermissions(courseId, getPagesAndResourcesPermissions(courseId));
  const isEditable = !isLoadingUserPermissions && canManagePagesAndResources;

  // Without a Learning URL, there is no "View live" button.
  const learningCourseUrl = getLearningCourseUrl(courseId);

  const { data: pages, isLoading, error, isError } = useCustomPages(courseId);
  const addPageMutation = useAddCustomPage(courseId);
  const deleteMutation = useDeleteCustomPage(courseId);
  const visibilityMutation = useUpdateCustomPageVisibility(courseId);
  const reorderMutation = useReorderCustomPages(courseId);
  const updatePageName = useUpdateCustomPageName(courseId);

  const isDenied = isError && (error as any)?.response?.status === 403;
  const isLoadError = isError && !isDenied;

  useEffect(() => {
    if (pages) {
      setOrderedPages(pages);
    }
  }, [pages]);

  const handleAddPage = () => {
    addPageMutation.mutate();
  };

  const handleReorder = () => (newPageOrder: CustomPage[]) => {
    reorderMutation.mutate(newPageOrder);
  };

  const handleEditClose = () => (content: any) => {
    navigate(getAuthoringPath(`/course/${courseId}/custom-pages`));
    if (!content?.metadata) {
      setCurrentPage(undefined);
      return;
    }
    updatePageName.mutate({ blockId: currentPage!, displayName: content.metadata.display_name });
    setCurrentPage(undefined);
  };

  const addPageStateProps = {
    labels: {
      default: intl.formatMessage(messages.addPageBodyLabel),
      pending: intl.formatMessage(messages.addingPageBodyLabel),
    },
    icons: {
      default: <Icon src={Add} />,
      pending: <Icon src={SpinnerSimple} className="icon-spin" />,
    },
    disabledStates: ['pending'],
  };

  // The page has one `<main>` in every state.
  if (isLoading || isLoadingUserPermissions) {
    return <main />;
  }
  if (isDenied) {
    return (
      <main data-testid="under-construction-placeholder" className="row justify-content-center m-6">
        <Placeholder />
      </main>
    );
  }
  return (
    <Container as="main" size="xl" className="p-4 pt-5">
      <Helmet>
        <title>
          {intl.formatMessage(messages.pageTitle, {
            headingTitle: intl.formatMessage(messages.heading),
            courseName: courseDetails?.name ?? '',
            siteName: getSiteConfig().siteName,
          })}
        </title>
      </Helmet>
      <div className="small gray-700">
        <Breadcrumb
          ariaLabel="Custom Page breadcrumbs"
          linkAs={Link}
          links={[
            {
              label: intl.formatMessage(messages.contentBreadcrumbLabel),
              to: getAuthoringPath(`/course/${courseId}`),
            },
            {
              label: intl.formatMessage(messages.pagesAndResourcesBreadcrumbLabel),
              to: getPagePath(courseId, 'true', 'tabs'),
            },
          ]}
        />
      </div>
      <ActionRow>
        <div className="h2">
          <FormattedMessage {...messages.heading} />
        </div>
        <ActionRow.Spacer />
        {isEditable && (
          <Button
            iconBefore={Add}
            onClick={handleAddPage}
            data-testid="header-add-button"
          >
            <FormattedMessage {...messages.addPageHeaderLabel} />
          </Button>
        )}
        {learningCourseUrl && (
          <Button
            {...getLinkProps(learningCourseUrl)}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="header-view-live-button"
          >
            <FormattedMessage {...messages.viewLiveLabel} />
          </Button>
        )}
      </ActionRow>
      {!isEditable && <ViewOnlyPermissionsAlert className="mt-3 mb-0" />}
      <hr />
      <Layout
        lg={[{ span: 9, offset: 0 }, { span: 3, offset: 0 }]}
        md={[{ span: 9, offset: 0 }, { span: 3, offset: 0 }]}
        sm={[{ span: 9, offset: 0 }, { span: 3, offset: 0 }]}
        xs={[{ span: 9, offset: 0 }, { span: 3, offset: 0 }]}
        xl={[{ span: 9, offset: 0 }, { span: 3, offset: 0 }]}
      >
        <Layout.Element>
          <ErrorAlert hideHeading isError={isLoadError}>
            {intl.formatMessage(messages.errorAlertMessage, { actionName: 'load' })}
          </ErrorAlert>
          <ErrorAlert hideHeading isError={addPageMutation.isError}>
            {intl.formatMessage(messages.errorAlertMessage, { actionName: 'add' })}
          </ErrorAlert>
          <ErrorAlert hideHeading isError={reorderMutation.isError}>
            {intl.formatMessage(messages.errorAlertMessage, { actionName: 'save' })}
          </ErrorAlert>
          <ErrorAlert hideHeading isError={deleteMutation.isError}>
            {intl.formatMessage(messages.errorAlertMessage, { actionName: 'delete' })}
          </ErrorAlert>
          <ErrorAlert hideHeading isError={visibilityMutation.isError}>
            {intl.formatMessage(messages.errorAlertMessage, { actionName: 'save' })}
          </ErrorAlert>
          <div className="small gray-700 mb-4">
            <FormattedMessage {...messages.note} />
          </div>
          <DraggableList itemList={orderedPages} setState={setOrderedPages} updateOrder={handleReorder}>
            {orderedPages.map((page) => (
              <SortableItem
                id={page.id}
                key={page.id}
                disabled={!isEditable}
                componentStyle={{
                  background: 'white',
                  borderRadius: '6px',
                  padding: '24px',
                  marginBottom: '16px',
                  boxShadow: '0px 1px 5px #ADADAD',
                }}
                actions={
                  <CustomPageCard
                    page={page}
                    courseId={courseId}
                    setCurrentPage={setCurrentPage}
                    onDelete={(blockId, onSettled) => deleteMutation.mutate(blockId, { onSettled })}
                    isDeleting={deleteMutation.isPending}
                    isEditable={isEditable}
                    onToggleVisibility={(blockId, courseStaffOnly) =>
                      visibilityMutation.mutate({
                        blockId,
                        metadata: { course_staff_only: !courseStaffOnly },
                      })}
                  />
                }
              />
            ))}
          </DraggableList>
          {isEditable && (
            <StatefulButton
              data-testid="body-add-button"
              onClick={handleAddPage}
              state={addPageMutation.isPending ? RequestStatus.PENDING : 'default'}
              {...addPageStateProps}
            />
          )}
        </Layout.Element>
        <Layout.Element>
          <div className="h4">
            <FormattedMessage {...messages.pageExplanationHeader} />
          </div>
          <div className="small gray-700">
            <FormattedMessage {...messages.pageExplanationBody} />
          </div>
          <hr />
          <div className="h4">
            <FormattedMessage {...messages.customPagesExplanationHeader} />
          </div>
          <div className="small gray-700">
            <FormattedMessage {...messages.customPagesExplanationBody} />
          </div>
          <hr />
          <div className="h4">
            <FormattedMessage {...messages.studentViewExplanationHeader} />
          </div>
          <div className="small gray-700">
            <FormattedMessage {...messages.studentViewExplanationBody} />
          </div>
          <Button
            data-testid="student-view-example-button"
            variant="link"
            size="sm"
            onClick={open}
            className="pl-0"
          >
            <FormattedMessage {...messages.studentViewExampleButton} />
          </Button>
        </Layout.Element>
      </Layout>
      <ModalDialog
        isOpen={isOpen}
        onClose={close}
        size="lg"
        title={intl.formatMessage(messages.studentViewModalTitle)}
        isOverflowVisible={false}
      >
        <ModalDialog.Header>
          <ModalDialog.Title>
            <FormattedMessage {...messages.studentViewModalTitle} />
          </ModalDialog.Title>
        </ModalDialog.Header>
        <ModalDialog.Body>
          <Image src={previewLmsStaticPages} fluid className="mb-3" />
          <div className="small">
            <FormattedMessage {...messages.studentViewModalBody} />
          </div>
        </ModalDialog.Body>
      </ModalDialog>
      <Routes>
        <Route
          path="/editor"
          element={
            <CustomPageEditorRoute
              courseId={courseId}
              pageId={currentPage}
              isEditable={isEditable}
              onClose={handleEditClose}
            />
          }
        />
      </Routes>
    </Container>
  );
};

export default CustomPages;
