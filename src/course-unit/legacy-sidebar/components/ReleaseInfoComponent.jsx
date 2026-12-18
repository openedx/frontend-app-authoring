import { useParams } from 'react-router-dom';
import { useIntl } from '@edx/frontend-platform/i18n';

import { useCourseUnitXBlockInfo } from '../../data/apiHooks';
import { getReleaseInfo } from '../utils';

const ReleaseInfoComponent = () => {
  const intl = useIntl();
  const { blockId } = useParams();
  const { data: unitData } = useCourseUnitXBlockInfo(blockId);
  const {
    releaseDate,
    releaseDateFrom,
  } = unitData ?? {};
  const releaseInfo = getReleaseInfo(intl, releaseDate, releaseDateFrom);

  if (releaseInfo.isScheduled) {
    return (
      <span className="course-unit-sidebar-date-and-with">
        <h6 className="course-unit-sidebar-date-timestamp m-0 d-inline">
          {releaseInfo.releaseDate}&nbsp;
        </h6>
        {releaseInfo.sectionNameMessage}
      </span>
    );
  }

  // istanbul ignore next
  // eslint-disable-next-line react/jsx-no-useless-fragment
  return <>{releaseInfo.message}</>;
};

export default ReleaseInfoComponent;
