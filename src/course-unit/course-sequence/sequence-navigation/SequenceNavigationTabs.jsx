import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';
import { Button } from '@openedx/paragon';
import { Plus as PlusIcon, ContentPasteGo as ContentPasteGoIcon } from '@openedx/paragon/icons';
import { useIntl } from '@openedx/frontend-base';

import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import { useCourseUnitContext } from '../../CourseUnitContext';
import { useCourseUnitXBlockInfo } from '../../data/apiHooks';
import messages from '../messages';
import { useIndexOfLastVisibleChild } from '../hooks';
import SequenceNavigationDropdown from './SequenceNavigationDropdown';
import { getAuthoringPath } from '@src/paths';
import UnitButton from './UnitButton';

const SequenceNavigationTabs = ({
  unitIds,
  unitId,
  handleCreateNewCourseXBlock,
  showPasteUnit,
}) => {
  const intl = useIntl();
  const navigate = useNavigate();
  const { courseId, canEditCourseContent } = useCourseAuthoringContext();
  const { setIsTitleEditFormOpen } = useCourseUnitContext();
  const { data: courseUnit } = useCourseUnitXBlockInfo(unitId);
  const sequenceId = courseUnit?.ancestorInfo?.ancestors?.[0]?.id;
  const sequenceChildAddable = courseUnit?.ancestorInfo?.ancestors?.[0]?.actions?.childAddable;

  const [
    indexOfLastVisibleChild,
    containerRef,
    invisibleStyle,
  ] = useIndexOfLastVisibleChild();
  const shouldDisplayDropdown = indexOfLastVisibleChild === -1;

  const handleAddNewSequenceUnit = () => {
    handleCreateNewCourseXBlock(
      { parentLocator: sequenceId, category: 'vertical', displayName: 'Unit' },
      ({ courseKey, locator }) => {
        navigate(getAuthoringPath(`/course/${courseKey}/container/${locator}/${sequenceId}`), courseId);
        setIsTitleEditFormOpen(true);
      },
    );
  };

  const handlePasteNewSequenceUnit = () => {
    handleCreateNewCourseXBlock({ parentLocator: sequenceId, stagedContent: 'clipboard' }, ({ courseKey, locator }) => {
      navigate(getAuthoringPath(`/course/${courseKey}/container/${locator}/${sequenceId}`), courseId);
      setIsTitleEditFormOpen(true);
    });
  };

  return (
    <div className="sequence-navigation-tabs-wrapper">
      <div className="sequence-navigation-tabs-container d-flex" ref={containerRef}>
        <div
          className="sequence-navigation-tabs d-flex flex-grow-1"
          style={shouldDisplayDropdown ? invisibleStyle : null}
        >
          {unitIds.map((buttonUnitId) => (
            <UnitButton
              key={buttonUnitId}
              unitId={buttonUnitId}
              isActive={unitId === buttonUnitId}
            />
          ))}
          {canEditCourseContent && sequenceChildAddable && (
            <Button
              className="sequence-navigation-tabs-action-btn"
              variant="outline-primary"
              iconBefore={PlusIcon}
              onClick={handleAddNewSequenceUnit}
            >
              {intl.formatMessage(messages.newUnitBtnText)}
            </Button>
          )}
          {canEditCourseContent && showPasteUnit && (
            <Button
              className="sequence-navigation-tabs-action-btn"
              variant="outline-primary"
              iconBefore={ContentPasteGoIcon}
              onClick={handlePasteNewSequenceUnit}
            >
              {intl.formatMessage(messages.pasteAsNewUnitLink)}
            </Button>
          )}
        </div>
      </div>
      {shouldDisplayDropdown && (
        <SequenceNavigationDropdown
          unitId={unitId}
          unitIds={unitIds}
          handleAddNewSequenceUnit={handleAddNewSequenceUnit}
          handlePasteNewSequenceUnit={handlePasteNewSequenceUnit}
          showPasteUnit={showPasteUnit}
        />
      )}
    </div>
  );
};

SequenceNavigationTabs.propTypes = {
  unitId: PropTypes.string.isRequired,
  unitIds: PropTypes.arrayOf(PropTypes.string).isRequired,
  handleCreateNewCourseXBlock: PropTypes.func.isRequired,
  showPasteUnit: PropTypes.bool.isRequired,
};

export default SequenceNavigationTabs;
