import { defineMessages } from '@openedx/frontend-base';

const messages = defineMessages({
  pageTitle: {
    id: 'course-authoring.course-rerun.page.title',
    defaultMessage: 'Create a re-run | {courseName} | {siteName}',
    description: 'Document title of the page that creates a re-run of a course. The course name is the course being re-run.',
  },
  rerunTitle: {
    id: 'course-authoring.course-rerun.title',
    defaultMessage: 'Create a re-run of',
  },
  cancelButton: {
    id: 'course-authoring.course-rerun.actions.button.cancel',
    defaultMessage: 'Cancel',
  },
});

export default messages;
