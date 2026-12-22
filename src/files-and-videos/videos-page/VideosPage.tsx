import { AgreementGated } from '@src/constants';
import { AlertAgreementGatedFeature } from '@src/generic/agreement-gated-feature';
import React from 'react';
import { Helmet } from 'react-helmet';

import { getSiteConfig, useIntl } from '@openedx/frontend-base';
import { Container } from '@openedx/paragon';
import VideosPageTableSlot from '@src/slots/VideosPageTableSlot';
import { RequestStatus } from '@src/data/constants';
import Placeholder from '@src/editors/Placeholder';
import EditVideoAlertsSlot from '@src/slots/EditVideoAlertsSlot';

import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import { EditFileErrors } from '@src/files-and-videos/generic';
import { getVideosPageLoadStatus, useVideosPage } from './data/apiHooks';
import messages from './messages';
import VideosPageProvider, { useVideosPageContext } from './VideosPageContext';
import { useVideoUploadContext } from './VideoUploadContext';

const VideosPageContent = () => {
  const intl = useIntl();
  const { courseId, courseDetails } = useCourseAuthoringContext();
  const {
    deleteStatus,
    updateStatus,
    errors,
    resetErrors,
  } = useVideosPageContext();
  const { addStatus, addErrors, resetAddErrors } = useVideoUploadContext();
  // Opening the page always loads a fresh list of videos.
  const videosPageQuery = useVideosPage(courseId, { refetchOnMount: 'always' });
  const loadingStatus = getVideosPageLoadStatus(videosPageQuery);

  const handleErrorReset = ({ errorType }: { errorType: string; }) => {
    if (errorType === 'add') {
      resetAddErrors();
    } else {
      resetErrors({ errorType });
    }
  };

  const pageTitle = (
    <Helmet>
      <title>
        {intl.formatMessage(messages.pageTitle, {
          headingTitle: intl.formatMessage(messages.heading),
          courseName: courseDetails?.name ?? '',
          siteName: getSiteConfig().siteName,
        })}
      </title>
    </Helmet>
  );

  if (loadingStatus === RequestStatus.DENIED) {
    return (
      <>
        {pageTitle}
        <main>
          <div data-testid="under-construction-placeholder" className="row justify-contnt-center m-6">
            <Placeholder />
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      {pageTitle}
      <Container as="main" size="xl" className="p-4 pt-4.5">
        <EditFileErrors
          resetErrors={handleErrorReset}
          errorMessages={{
            ...errors,
            add: addErrors,
            loading: loadingStatus === RequestStatus.FAILED ? 'Failed to load videos' : '',
          }}
          addFileStatus={addStatus}
          deleteFileStatus={deleteStatus}
          updateFileStatus={updateStatus}
          loadingStatus={loadingStatus}
        />
        <AlertAgreementGatedFeature
          gatingTypes={[AgreementGated.UPLOAD, AgreementGated.UPLOAD_VIDEOS]}
        />
        <EditVideoAlertsSlot courseId={courseId} />
        <h2>{intl.formatMessage(messages.heading)}</h2>
        <VideosPageTableSlot courseId={courseId} />
      </Container>
    </>
  );
};

const VideosPage = () => {
  const { courseId } = useCourseAuthoringContext();
  return (
    <VideosPageProvider courseId={courseId}>
      <VideosPageContent />
    </VideosPageProvider>
  );
};

export default VideosPage;
