import React from 'react';
import PropTypes from 'prop-types';
import { useIntl, FormattedMessage } from '@openedx/frontend-base';
import {
  Button,
  Card,
  MailtoLink,
  Hyperlink,
} from '@openedx/paragon';
import { Email as EmailIcon } from '@openedx/paragon/icons';

import { getAuthoringConfig } from '@src/config';

import messages from './messages';

const CoursePromotionCard = ({
  lmsLinkForAboutPage,
  courseDisplayName,
  platformName,
  isEditable = true,
}) => {
  const intl = useIntl();

  const emailSubject = intl.formatMessage(
    {
      id: 'course-authoring.schedule.basic.email.subject',
      defaultMessage: 'Enroll in {courseDisplayName}.',
    },
    { courseDisplayName },
  );

  const emailBody = intl.formatMessage(
    {
      id: 'course-authoring.schedule.basic.email.body',
      defaultMessage:
        'The course {courseDisplayName}, provided by {platformName}, is open for enrollment. Please navigate to this course at {lmsLinkForAboutPage} to enroll.',
    },
    { courseDisplayName, platformName, lmsLinkForAboutPage },
  );

  const promotionTitle = (
    <FormattedMessage
      id="course-authoring.schedule.basic.promotion.title"
      defaultMessage="Course summary page {smallText}"
      values={{
        smallText: <small>(for student enrollment and access)</small>,
      }}
    />
  );

  const inviteButton = (
    <Button
      variant="outline-primary"
      iconBefore={EmailIcon}
      size="sm"
      disabled={!isEditable}
    >
      {intl.formatMessage(messages.basicPromotionButton)}
    </Button>
  );

  return (
    <Card>
      <Card.Header
        className="h4 px-3 text-gray-500"
        title={promotionTitle}
        size="sm"
      />
      <Card.Section className="px-3 py-1">
        <Hyperlink
          destination={lmsLinkForAboutPage}
          className="lead info-500 small text-decoration-none"
          target="_blank"
          showLaunchIcon={false}
        >
          {lmsLinkForAboutPage}
        </Hyperlink>
      </Card.Section>
      <Card.Divider />
      <Card.Footer className="p-3 justify-content-start">
        {isEditable ?
          (
            <MailtoLink
              to={getAuthoringConfig().INVITE_STUDENTS_EMAIL_TO}
              subject={emailSubject}
              body={emailBody}
            >
              {inviteButton}
            </MailtoLink>
          ) :
          inviteButton}
      </Card.Footer>
    </Card>
  );
};

CoursePromotionCard.propTypes = {
  lmsLinkForAboutPage: PropTypes.string.isRequired,
  courseDisplayName: PropTypes.string.isRequired,
  platformName: PropTypes.string.isRequired,
  isEditable: PropTypes.bool,
};

export default CoursePromotionCard;
