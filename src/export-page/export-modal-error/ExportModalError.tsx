import { useEffect, useState } from 'react';
import { useIntl } from '@openedx/frontend-base';
import { Error as ErrorIcon } from '@openedx/paragon/icons';
import { useNavigate } from 'react-router-dom';

import ModalNotification from '@src/generic/modal-notification';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import { getAuthoringPath, getUnitPagePath } from '@src/paths';
import { getCmsUrl } from '@src/urls';
import messages from './messages';
import { useCourseExportContext } from '../CourseExportContext';

const ExportModalError = () => {
  const intl = useIntl();
  const navigate = useNavigate();
  const { courseId } = useCourseAuthoringContext();
  const {
    fetchExportErrorMessage,
    errorUnitUrl,
  } = useCourseExportContext();

  const [isErrorModalOpen, setIsErrorModalOpen] = useState(false);

  useEffect(() => {
    if (fetchExportErrorMessage) {
      setIsErrorModalOpen(true);
    }
  }, [fetchExportErrorMessage]);

  const handleUnitRedirect = () => {
    // The backend gives the unit as a legacy Studio path, which legacy Studio redirects to this app's unit page.
    const unitPagePath = getUnitPagePath(courseId, errorUnitUrl ?? '');
    if (unitPagePath) {
      navigate(unitPagePath);
    } else {
      window.location.assign(getCmsUrl(errorUnitUrl ?? ''));
    }
  };
  const handleRedirectCourseHome = () => {
    navigate(getAuthoringPath(`/course/${courseId}`));
  };
  return (
    <ModalNotification
      isOpen={isErrorModalOpen}
      title={intl.formatMessage(messages.errorTitle)}
      message={intl.formatMessage(
        errorUnitUrl
          ? messages.errorDescriptionUnit
          : messages.errorDescriptionNotUnit,
        { errorMessage: fetchExportErrorMessage },
      )}
      cancelButtonText={intl.formatMessage(
        errorUnitUrl ? messages.errorCancelButtonUnit : messages.errorCancelButtonNotUnit,
      )}
      actionButtonText={intl.formatMessage(
        errorUnitUrl ? messages.errorActionButtonUnit : messages.errorActionButtonNotUnit,
      )}
      handleCancel={() => setIsErrorModalOpen(false)}
      handleAction={errorUnitUrl ? handleUnitRedirect : handleRedirectCourseHome}
      variant="danger"
      icon={ErrorIcon}
    />
  );
};

export default ExportModalError;
