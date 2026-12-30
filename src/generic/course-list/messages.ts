import { defineMessages } from '@edx/frontend-platform/i18n';

const messages = defineMessages({
  coursesPaginationInfo: {
    id: 'course-authoring.studio-home.courses.pagination.info',
    defaultMessage: 'Showing {length} of {total}',
    description: 'Pagination summary showing the number of courses visible on the current page ({length}) out of the total number of courses matching the current filters ({total}).',
  },
  paginationLabel: {
    id: 'course-authoring.course-list.pagination.label',
    defaultMessage: 'Course list pagination',
    description: 'Accessible label for the course list pagination navigation',
  },
  selectionLabel: {
    id: 'course-authoring.course-list.selection.label',
    defaultMessage: 'Select a course',
    description: 'Accessible label for the radio group used to select a course from the course list',
  },
});

export default messages;
