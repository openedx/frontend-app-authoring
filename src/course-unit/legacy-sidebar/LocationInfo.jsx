import { useParams } from 'react-router-dom';
import useCourseUnitData from './hooks';
import { useCourseUnitXBlockInfo } from '../data/apiHooks';
import { SidebarBody, SidebarFooter, SidebarHeader } from './components';

const LocationInfo = () => {
  const { blockId } = useParams();
  const { data: unitData } = useCourseUnitXBlockInfo(blockId);
  const {
    title,
    locationId,
    releaseLabel,
    visibilityState,
    visibleToStaffOnly,
  } = useCourseUnitData(unitData ?? {});

  return (
    <>
      <SidebarHeader
        title={title}
        visibilityState={visibilityState}
        displayUnitLocation
      />
      <SidebarBody
        locationId={locationId}
        releaseLabel={releaseLabel}
        displayUnitLocation
      />
      <SidebarFooter
        locationId={locationId}
        visibleToStaffOnly={visibleToStaffOnly}
        displayUnitLocation
      />
    </>
  );
};

LocationInfo.propTypes = {};

export default LocationInfo;
