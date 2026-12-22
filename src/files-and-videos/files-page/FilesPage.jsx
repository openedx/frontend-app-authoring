import { getSiteConfig, useIntl } from '@openedx/frontend-base';

import { Container } from '@openedx/paragon';
import React from 'react';
import { Helmet } from 'react-helmet';

import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import FilesPageTableSlot from '@src/slots/FilesPageTableSlot';
import Placeholder from '@src/editors/Placeholder';
import { RequestStatus } from '@src/data/constants';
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
    return (
      <main>
        <Loading />
      </main>
    );
  }

  if (!isLoadingPermissions && !canViewFiles) {
    return (
      <main>
        <PermissionDeniedAlert />
      </main>
    );
  }

  if (loadingStatus === RequestStatus.DENIED) {
    return (
      <main>
        <div data-testid="under-construction-placeholder" className="row justify-contnt-center m-6">
          <Placeholder />
        </div>
      </main>
    );
  }

  return (
    <FilesPageProvider courseId={courseId}>
      <Helmet>
        <title>
          {intl.formatMessage(messages.pageTitle, {
            headingTitle: intl.formatMessage(messages.heading),
            courseName: courseDetails?.name ?? '',
            siteName: getSiteConfig().siteName,
          })}
        </title>
      </Helmet>
      <Container as="main" size="xl" className="p-4 pt-4.5">
        <FilesPageErrors loadingStatus={loadingStatus} />
        <AlertAgreementGatedFeature
          gatingTypes={[AgreementGated.UPLOAD, AgreementGated.UPLOAD_FILES]}
        />
        <EditFileAlertsSlot courseId={courseId} />
        <div className="h2">
          {intl.formatMessage(messages.heading)}
        </div>
        {loadingStatus !== RequestStatus.FAILED && <FilesPageTableSlot courseId={courseId} />}
      </Container>
    </FilesPageProvider>
  );
};

export default FilesPage;
