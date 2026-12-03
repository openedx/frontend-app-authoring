import React from 'react';
import PropTypes from 'prop-types';
import { Stack } from '@openedx/paragon';
import { useIntl } from '@edx/frontend-platform/i18n';

import CourseItem from './course-item';
import messages from './messages';

const ProcessingCourses = ({ courses }) => {
  const intl = useIntl();

  return (
    <>
      <div className="text-gray-500 small" data-testid="processing-courses-title">
        {intl.formatMessage(messages.processingTitle)}
      </div>
      <hr />
      <Stack gap={3} className="border-bottom border-light-400 mb-4 px-4 pt-3">
        {courses.map((course) => (
          <CourseItem
            course={course}
            key={course.courseKey}
          />
        ))}
      </Stack>
    </>
  );
};

ProcessingCourses.propTypes = {
  /** The in-process course actions (reruns running or failed) from the course list. */
  courses: PropTypes.arrayOf(PropTypes.shape({
    courseKey: PropTypes.string.isRequired,
  })).isRequired,
};

export default ProcessingCourses;
