import PropTypes from 'prop-types';
import { Button } from '@openedx/paragon';
import { Link } from 'react-router-dom';

import { getAuthoringPath } from '@src/paths';

/** Links to the course's Files page, where the pasted files are. */
const ActionButton = ({ courseId, title }) => (
  <Button
    as={Link}
    to={getAuthoringPath(`/course/${courseId}/assets`)}
    size="sm"
  >
    {title}
  </Button>
);

ActionButton.propTypes = {
  courseId: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
};

export default ActionButton;
