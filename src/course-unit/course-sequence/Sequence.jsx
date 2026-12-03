import PropTypes from 'prop-types';
import classNames from 'classnames';
import { breakpoints, useWindowSize } from '@openedx/paragon';
import { useIntl } from '@edx/frontend-platform/i18n';

import Loading from '@src/generic/Loading';

import { useCourseSectionVertical } from '../data/apiHooks';
import SequenceNavigation from './sequence-navigation/SequenceNavigation';
import messages from './messages';

const Sequence = ({
  courseId,
  sequenceId,
  unitId,
  handleCreateNewCourseXBlock,
  showPasteUnit,
}) => {
  const intl = useIntl();
  const shouldDisplayNotificationTriggerInSequence = useWindowSize().width < breakpoints.small.minWidth;
  // The subsection and its units come with the unit's data.
  const { data, isLoading } = useCourseSectionVertical(unitId);

  const defaultContent = (
    <div className="sequence-container d-inline-flex flex-row">
      <div
        className={classNames('sequence w-100', { 'position-relative': shouldDisplayNotificationTriggerInSequence })}
      >
        <SequenceNavigation
          sequenceId={sequenceId}
          unitId={unitId}
          courseId={courseId}
          handleCreateNewCourseXBlock={handleCreateNewCourseXBlock}
          showPasteUnit={showPasteUnit}
        />
      </div>
    </div>
  );

  if (isLoading) {
    if (!sequenceId) {
      return <div>{intl.formatMessage(messages.sequenceNoContent)}</div>;
    }

    return <Loading />;
  }

  if (data) {
    return defaultContent;
  }

  // sequence status 'failed' and any other unexpected sequence status.
  return (
    <p className="sequence-load-failure-msg text-center py-5 mx-auto">
      {intl.formatMessage(messages.sequenceLoadFailure)}
    </p>
  );
};

Sequence.propTypes = {
  unitId: PropTypes.string,
  courseId: PropTypes.string.isRequired,
  sequenceId: PropTypes.string,
  handleCreateNewCourseXBlock: PropTypes.func.isRequired,
  showPasteUnit: PropTypes.bool.isRequired,
};

Sequence.defaultProps = {
  sequenceId: null,
  unitId: null,
};

export default Sequence;
