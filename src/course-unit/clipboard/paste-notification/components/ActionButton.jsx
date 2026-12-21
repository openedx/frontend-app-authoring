import PropTypes from 'prop-types';
import { Button } from '@openedx/paragon';
import { Link } from 'react-router-dom';
import { getSiteConfig } from '@openedx/frontend-base';

const ActionButton = ({ courseId, title }) => (
  <Button
    as={Link}
    to={`${getSiteConfig().cmsBaseUrl}/assets/${courseId}/`}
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
