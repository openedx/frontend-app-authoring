import { type FC } from 'react';
import { Button } from '@openedx/paragon';
import { Link, useParams } from 'react-router-dom';

import { useCourseSectionVertical } from '@src/course-unit/data/apiHooks';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';

import { getAuthoringPath } from '@src/paths';

import UnitIcon from './UnitIcon';

interface Props {
  unitId: string;
  className?: string;
  showTitle?: boolean;
  isActive?: boolean;
}

const UnitButton: FC<Props> = ({
  unitId,
  className,
  isActive, // passed from parent (SequenceNavigationTabs)
  showTitle = false,
}) => {
  const { courseId } = useCourseAuthoringContext();
  // The units of the subsection come with the data of the unit that's open.
  const { blockId } = useParams();
  const { data } = useCourseSectionVertical(blockId);
  const sequenceId = data?.sequence?.id;

  const unit = data?.units?.find((item) => item.id === unitId);
  // Not typed: `contentType` may be any block type, and UnitIcon falls back to a default icon.
  const { title, contentType }: Record<string, any> = unit || {};

  return (
    <Button
      className={className}
      variant={isActive ? 'primary' : 'outline-primary'}
      as={Link}
      title={title}
      to={getAuthoringPath(`/course/${courseId}/container/${unitId}/${sequenceId}/`)}
      data-testid="course-unit-btn"
    >
      <UnitIcon type={contentType} />
      {showTitle && <span className="unit-title">{title}</span>}
    </Button>
  );
};

export default UnitButton;
