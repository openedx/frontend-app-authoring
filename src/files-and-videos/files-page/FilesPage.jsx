import { useIntl } from '@openedx/frontend-base';

import { Container } from '@openedx/paragon';
import React from 'react';
import { Helmet } from 'react-helmet';

import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import CourseFilesSlot from '@src/slots/CourseFilesSlot';
import Placeholder from '@src/editors/Placeholder';
import { RequestStatus } from '@src/data/constants';
import getPageHeadTitle from '@src/generic/utils';
import EditFileAlertsSlot from '@src/slots/EditFileAlertsSlot';
import { AlertAgreementGatedFeature } from '@src/generic/agreement-gated-feature';
import { AgreementGated } from '@src/constants';

import { useCourseUserPermissions } from '@src/authz/hooks';
import { getFilesPermissions } from '@src/authz/permissionHelpers';
import PermissionDeniedAlert from '@src/generic/PermissionDeniedAlert';
import { useLoadAllCourseAssets } from './data/apiHooks';
import { FilesPageProvider } from './FilesPageContext';
import FilesPageErrors from './FilesPageErrors';
import { getAssetsLoadingStatus } from './requestStatus';
import Loading from '@src/generic/Loading';
import messages from './messages';
import './FilesPage.scss';

const FilesPage = () => {
  const intl = useIntl();
  const { courseId, courseDetails } = useCourseAuthoringContext();
  const loadingStatus = getAssetsLoadingStatus(useLoadAllCourseAssets(courseId));

  const {
    isLoading: isLoadingPermissions,
    canViewFiles,
  } = useCourseUserPermissions(courseId, getFilesPermissions(courseId));

  if (isLoadingPermissions) {
    return <Loading />;
  }

  if (!isLoadingPermissions && !canViewFiles) {
    return <PermissionDeniedAlert />;
  }

  if (loadingStatus === RequestStatus.DENIED) {
    return (
      <div data-testid="under-construction-placeholder" className="row justify-contnt-center m-6">
        <Placeholder />
      </div>
    );
  }

  return (
    <FilesPageProvider courseId={courseId}>
      <Helmet>
        <title>{getPageHeadTitle(courseDetails?.name || '', intl.formatMessage(messages.heading))}</title>
      </Helmet>
      <Container size="xl" className="p-4 pt-4.5">
        <FilesPageErrors loadingStatus={loadingStatus} />
        <AlertAgreementGatedFeature
          gatingTypes={[AgreementGated.UPLOAD, AgreementGated.UPLOAD_FILES]}
        />
        <EditFileAlertsSlot courseId={courseId} />
        <div className="h2">
          {intl.formatMessage(messages.heading)}
        </div>
        {loadingStatus !== RequestStatus.FAILED && <CourseFilesSlot courseId={courseId} />}
      </Container>
    </FilesPageProvider>
  );
};

export default FilesPage;
