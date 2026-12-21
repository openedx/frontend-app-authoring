import { useContext, useMemo } from 'react';
import PropTypes from 'prop-types';

import { useIntl } from '@openedx/frontend-base';
import { Icon, IconButton } from '@openedx/paragon';
import { ArrowForward, Settings } from '@openedx/paragon/icons';
import { useNavigate, Link } from 'react-router-dom';

import { useCourseUserPermissions } from '@src/authz/hooks';
import { getAdvancedSettingsPermissions } from '@src/authz/permissionHelpers';
import { getAuthoringPath } from '@src/paths';
import messages from '@src/pages-and-resources/messages';
import { PagesAndResourcesContext } from '@src/pages-and-resources/PagesAndResourcesProvider';
import { useCourseAppSettings } from '@src/slots/CourseAppSettingsSlot/useCourseAppSettings';

const PageSettingButton = ({
  id,
  courseId,
  legacyLink,
  allowedOperations,
}) => {
  const { formatMessage } = useIntl();
  const { path: pagesAndResourcesPath, isEditable } = useContext(PagesAndResourcesContext);
  const { canManageAdvancedSettings } = useCourseUserPermissions(courseId, getAdvancedSettingsPermissions(courseId));
  const { hasSettings } = useCourseAppSettings();
  const navigate = useNavigate();

  const determineLinkDestination = useMemo(() => (
    legacyLink?.includes('textbooks') || legacyLink?.includes('tabs')
      ? getAuthoringPath(`/course/${courseId}/${id.replace('_', '-')}`)
      : null
  ), [legacyLink, courseId, id]);

  const canConfigureOrEnable = allowedOperations?.configure || allowedOperations?.enable;

  if (!isEditable) {
    return null;
  }

  if (determineLinkDestination) {
    return (
      <Link to={determineLinkDestination}>
        <IconButton
          src={ArrowForward}
          iconAs={Icon}
          size="inline"
          alt={formatMessage(messages.settings)}
        />
      </Link>
    );
  }

  if (!canConfigureOrEnable) {
    return null;
  }

  // The gear opens the course app's settings form, so there is no gear without one.
  if (!hasSettings(id)) {
    return null;
  }

  const isGearDisabled = (id === 'progress' || id === 'wiki') && !canManageAdvancedSettings;

  return (
    <IconButton
      src={Settings}
      iconAs={Icon}
      size="inline"
      alt={formatMessage(messages.settings)}
      disabled={isGearDisabled}
      onClick={() => navigate(`${pagesAndResourcesPath}/${id}/settings`)}
    />
  );
};

PageSettingButton.defaultProps = {
  legacyLink: null,
  allowedOperations: null,
  courseId: null,
};

PageSettingButton.propTypes = {
  id: PropTypes.string.isRequired,
  courseId: PropTypes.string,
  legacyLink: PropTypes.string,
  allowedOperations: PropTypes.shape({
    configure: PropTypes.bool,
    enable: PropTypes.bool,
  }),
};

export default PageSettingButton;
