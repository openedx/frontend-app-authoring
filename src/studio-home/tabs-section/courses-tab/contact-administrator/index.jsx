import React from 'react';
import PropTypes from 'prop-types';
import { Button, Card } from '@openedx/paragon';
import { Add as AddIcon } from '@openedx/paragon/icons';
import { useIntl } from '@edx/frontend-platform/i18n';

import { useStudioHomeData } from '../../../data/apiHooks';
import messages from '../../../messages';

const ContactAdministrator = ({
  hasAbilityToCreateCourse,
  showNewCourseContainer,
  onClickNewCourse,
}) => {
  const intl = useIntl();
  const { data: studioHomeData } = useStudioHomeData();
  const studioShortName = studioHomeData?.studioShortName;

  return (
    <Card variant="muted">
      <Card.Section
        title={intl.formatMessage(messages.defaultSection_1_Title, { studioShortName })}
        className="small"
      >
        {intl.formatMessage(messages.defaultSection_1_Description)}
      </Card.Section>
      {hasAbilityToCreateCourse && (
        <>
          <Card.Divider />
          <Card.Section
            className="small"
            title={intl.formatMessage(messages.defaultSection_2_Title)}
            actions={
              <Button
                iconBefore={AddIcon}
                variant="outline-primary"
                data-testid="contact-admin-create-course"
                disabled={!hasAbilityToCreateCourse || showNewCourseContainer}
                onClick={onClickNewCourse}
              >
                {intl.formatMessage(messages.btnAddNewCourseText)}
              </Button>
            }
          >
            {intl.formatMessage(messages.defaultSection_2_Description)}
          </Card.Section>
        </>
      )}
    </Card>
  );
};

ContactAdministrator.defaultProps = {
  hasAbilityToCreateCourse: false,
};

ContactAdministrator.propTypes = {
  hasAbilityToCreateCourse: PropTypes.bool,
  showNewCourseContainer: PropTypes.bool.isRequired,
  onClickNewCourse: PropTypes.func.isRequired,
};

export default ContactAdministrator;
